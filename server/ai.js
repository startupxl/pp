// AI-assist endpoints: draft content, conversational coach, narrative
// generation, and framework recommendation. Every route here is gated by
// requireAuth() + requireAIQuota() (mounted per-route below) and is
// deliberately scoped to "help with a specific Principle Pitch framework" —
// the framework name/description come from our own catalog (seed.js), never
// from client input, so a request can't be used to steer the model
// arbitrarily off-topic.
import express from "express";
import { requireAuth } from "./auth.js";
import { requireAIQuota, recordAIUsage } from "./aiQuota.js";
import { chatComplete, AIConfigError, AIUpstreamError } from "./openai.js";
import { frameworks } from "./seed.js";
import { getFrameworkGuide } from "./frameworkGuideText.js";
import * as store from "./store.js";
import { limitPerMinute } from "./limits.js";
import { planLimitsFor, currentPeriod } from "./plans.js";
import { SCOPE_RULE, buildCoachMessages, parseCoachReply } from "./coach.js";

const router = express.Router();
const limit = limitPerMinute("ai", 20);

/** Text from the request, cut to a length worth paying to send. */
const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function frameworkByTool(tool) {
  return frameworks.find((f) => f.tool === tool) || null;
}


// Returns true if the error was an AI-specific error and a response was
// already sent; false means the caller should still pass it to next(err).
function handleAIError(err, res) {
  // The provider's own message can name keys and accounts, so it's logged, not shown.
  if (err instanceof AIConfigError || err instanceof AIUpstreamError) console.error("AI request failed:", err.message);
  if (err instanceof AIConfigError) {
    res.status(503).json({ error: "The AI coach isn't available right now." });
    return true;
  }
  if (err instanceof AIUpstreamError) {
    res.status(502).json({ error: "The AI coach didn't answer. Try again in a minute." });
    return true;
  }
  return false;
}

// ---------- Usage ----------
router.get(
  "/usage",
  requireAuth(),
  async (req, res, next) => {
    try {
      const subscription = await store.getSubscription(req.user.uid);
      const limits = planLimitsFor(subscription);
      const period = currentPeriod();
      const usage = await store.getUsage(req.user.uid, period);
      res.json({
        plan: limits.plan,
        monthlyActions: limits.monthlyActions,
        unlimited: limits.unlimited,
        aiIncluded: limits.aiIncluded,
        used: usage.used,
        addonBalance: usage.addonBalance,
        remaining: limits.unlimited
          ? null
          : Math.max(0, limits.monthlyActions + usage.addonBalance - usage.used),
      });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- Draft content for a specific field ----------
router.post(
  "/draft",
  requireAuth(),
  limit,
  requireAIQuota(1),
  async (req, res, next) => {
    try {
      const { tool } = req.body;
      const fieldLabel = text(req.body.fieldLabel, 200);
      const context = text(req.body.context, 8000);
      const framework = frameworkByTool(tool);
      if (!framework) return res.status(400).json({ error: "Unknown tool" });

      const guide = getFrameworkGuide(tool);
      const system = [
        `You are a writing assistant embedded in the "${framework.name}" (${framework.category}) tool inside Principle Pitch.`,
        guide ? `What this framework is: ${guide.whatItIs}` : "",
        `Write a short, concrete starter draft for the field "${fieldLabel || "this field"}" based on the context the user provides. Return only the draft text, no preamble, no markdown headers, 1-4 sentences or a short bullet list as appropriate to the field.`,
        SCOPE_RULE,
      ]
        .filter(Boolean)
        .join("\n");

      const userMsg = context
        ? `Context so far:\n${context}\n\nDraft the "${fieldLabel || "field"}" content.`
        : `No context was provided yet. Write a plausible, clearly-a-starting-point draft for "${fieldLabel || "this field"}" that the user can edit.`;

      const result = await chatComplete(
        [
          { role: "system", content: system },
          { role: "user", content: userMsg },
        ],
        { maxTokens: 300 }
      );

      await recordAIUsage(req, { feature: "draft", tool, tokensIn: result.tokensIn, tokensOut: result.tokensOut });
      res.json({ text: result.text });
    } catch (err) {
      handleAIError(err, res) || next(err);
    }
  }
);

// ---------- Conversational coach ----------
router.post(
  "/coach",
  requireAuth(),
  limit,
  requireAIQuota(1),
  async (req, res, next) => {
    try {
      const { tool, message, history, data, title, mode, allowedActions } = req.body;
      const framework = frameworkByTool(tool);
      if (!framework) return res.status(400).json({ error: "Unknown tool" });
      const checking = mode === "check";
      if (!checking && !text(message, 1)) return res.status(400).json({ error: "message is required" });

      const messages = buildCoachMessages({
        framework,
        guide: getFrameworkGuide(tool),
        title: typeof title === "string" ? title.slice(0, 200) : undefined,
        data,
        message,
        history,
        mode: checking ? "check" : "chat",
        allowedActions: Array.isArray(allowedActions)
          ? allowedActions
              .map((a) =>
                typeof a === "string"
                  ? a.slice(0, 40)
                  : a && typeof a.type === "string"
                    ? { type: a.type.slice(0, 40), payload: typeof a.payload === "string" ? a.payload.slice(0, 300) : undefined }
                    : null
              )
              .filter(Boolean)
              .slice(0, 10)
          : [],
      });
      const result = await chatComplete(messages, { maxTokens: checking ? 700 : 400 });

      await recordAIUsage(req, { feature: "coach", tool, tokensIn: result.tokensIn, tokensOut: result.tokensOut });
      // Check mode answers with JSON suggestions; chat stays plain text. `text` is kept for older callers.
      const { reply, suggestions } = checking ? parseCoachReply(result.text) : { reply: result.text, suggestions: [] };
      res.json({ text: reply, reply, suggestions });
    } catch (err) {
      handleAIError(err, res) || next(err);
    }
  }
);

// ---------- Narrative / pitch generation from a finished document ----------
router.post(
  "/narrative",
  requireAuth(),
  limit,
  requireAIQuota(1),
  async (req, res, next) => {
    try {
      const { tool, documentData } = req.body;
      const title = text(req.body.title, 200);
      const framework = frameworkByTool(tool);
      if (!framework) return res.status(400).json({ error: "Unknown tool" });

      const dataText = JSON.stringify(documentData || {}, null, 2).slice(0, 6000);
      const system = [
        `You turn a completed "${framework.name}" workspace into a short written narrative or pitch, suitable for sharing with stakeholders.`,
        "Write in clear prose (a few short paragraphs, no markdown headers, minimal bullet points). Base every claim strictly on the structured data provided — never invent numbers or facts that aren't in it. If the data is sparse, say so plainly rather than padding with generic filler.",
        SCOPE_RULE,
      ].join("\n");

      const userMsg = `Workspace title: ${title || "Untitled"}\n\nStructured data:\n${dataText}\n\nWrite the narrative.`;

      const result = await chatComplete(
        [
          { role: "system", content: system },
          { role: "user", content: userMsg },
        ],
        { maxTokens: 700 }
      );

      await recordAIUsage(req, { feature: "narrative", tool, tokensIn: result.tokensIn, tokensOut: result.tokensOut });
      res.json({ text: result.text });
    } catch (err) {
      handleAIError(err, res) || next(err);
    }
  }
);

// ---------- Smarter framework recommendation ----------
router.post(
  "/recommend",
  requireAuth(),
  limit,
  requireAIQuota(1),
  async (req, res, next) => {
    try {
      const situation = text(req.body.situation, 4000);
      if (!situation) return res.status(400).json({ error: "situation is required" });

      const catalog = frameworks
        .filter((f) => f.tool)
        .map((f) => `- ${f.name} (tool key: ${f.tool}, category: ${f.category}): ${f.description}`)
        .join("\n");

      const system = [
        "You recommend Principle Pitch frameworks that fit a user's described business situation.",
        "Choose 1-3 frameworks strictly from the catalog below. Respond ONLY as compact JSON: " +
          '{"recommendations":[{"tool":"<tool key from catalog>","why":"<1 sentence, specific to their situation>"}]}. ' +
          "No prose outside the JSON.",
        `Catalog:\n${catalog}`,
      ].join("\n");

      const result = await chatComplete(
        [
          { role: "system", content: system },
          { role: "user", content: situation },
        ],
        { maxTokens: 400, temperature: 0.3 }
      );

      let parsed;
      try {
        parsed = JSON.parse(result.text.replace(/^```json\s*|```$/g, "").trim());
      } catch {
        parsed = { recommendations: [] };
      }
      // Filter to real, known tool keys only — never trust the model's output blindly.
      const known = new Set(frameworks.filter((f) => f.tool).map((f) => f.tool));
      const recommendations = (parsed.recommendations || [])
        .filter((r) => known.has(r.tool))
        .slice(0, 3)
        .map((r) => {
          const fw = frameworkByTool(r.tool);
          return { tool: r.tool, name: fw.name, why: r.why };
        });

      await recordAIUsage(req, { feature: "recommend", tokensIn: result.tokensIn, tokensOut: result.tokensOut });
      res.json({ recommendations });
    } catch (err) {
      handleAIError(err, res) || next(err);
    }
  }
);

export default router;
