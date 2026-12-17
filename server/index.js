import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import * as store from "./store.js";
import { goals as seedGoals } from "./seed.js";
import { generateSwot } from "./analysisEngine.js";
import { requireAuth } from "./auth.js";
import aiRouter from "./ai.js";
import billingRouter from "./billing.js";
import accountRouter from "./account.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.join(__dirname, "..", "client", "dist");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

// Small helper so route handlers can stay readable without try/catch everywhere.
function asyncRoute(fn) {
  return (req, res, next) => fn(req, res, next).catch(next);
}

// ---------- Frameworks ----------
app.get(
  "/api/frameworks",
  asyncRoute(async (req, res) => {
    const { category, complexity, q } = req.query;
    const result = await store.getFrameworks({ category, complexity, q });
    res.json(result);
  })
);

app.get(
  "/api/frameworks/:id",
  asyncRoute(async (req, res) => {
    const framework = await store.getFramework(req.params.id);
    if (!framework) return res.status(404).json({ error: "Not found" });
    res.json(framework);
  })
);

app.get("/api/goals", (req, res) => {
  res.json({ goals: seedGoals });
});

// ---------- Sessions (SWOT Workshop instances) ----------
// All /api/sessions* and /api/documents* routes require a valid Firebase ID
// token; req.user.uid is threaded through as the userId on every store call.
app.get(
  "/api/sessions",
  requireAuth(),
  asyncRoute(async (req, res) => {
    const sessions = await store.listSessions(req.user.uid);
    res.json({ sessions });
  })
);

app.post(
  "/api/sessions",
  requireAuth(),
  asyncRoute(async (req, res) => {
    const { title, frameworkId, contextText } = req.body;
    const session = await store.createSession({
      userId: req.user.uid,
      title,
      frameworkId,
      contextText,
    });
    res.status(201).json(session);
  })
);

app.get(
  "/api/sessions/:id",
  requireAuth(),
  asyncRoute(async (req, res) => {
    const result = await store.getSessionWithAnalysis(req.params.id, req.user.uid);
    if (!result) return res.status(404).json({ error: "Not found" });
    res.json(result);
  })
);

app.patch(
  "/api/sessions/:id",
  requireAuth(),
  asyncRoute(async (req, res) => {
    const session = await store.updateSession(req.params.id, req.user.uid, req.body);
    if (!session) return res.status(404).json({ error: "Not found" });
    res.json(session);
  })
);

app.delete(
  "/api/sessions/:id",
  requireAuth(),
  asyncRoute(async (req, res) => {
    await store.deleteSession(req.params.id, req.user.uid);
    res.status(204).end();
  })
);

// ---------- Analysis generation ----------
app.post(
  "/api/sessions/:id/generate",
  requireAuth(),
  asyncRoute(async (req, res) => {
    const existing = await store.getSession(req.params.id, req.user.uid);
    if (!existing) return res.status(404).json({ error: "Not found" });

    const contextText = req.body.contextText ?? existing.contextText;
    const session = await store.updateSession(req.params.id, req.user.uid, {
      contextText,
      stage: "analysis",
    });

    const result = generateSwot(contextText);
    const analysis = await store.saveAnalysis(req.params.id, result);

    res.json({ session, analysis });
  })
);

app.post(
  "/api/sessions/:id/commit",
  requireAuth(),
  asyncRoute(async (req, res) => {
    const session = await store.updateSession(req.params.id, req.user.uid, {
      stage: "strategy",
      committed: true,
    });
    if (!session) return res.status(404).json({ error: "Not found" });
    res.json(session);
  })
);

// Set while the data store couldn't be prepared at startup: an error code only
// (e.g. ER_ACCESS_DENIED_ERROR, ECONNREFUSED), never credentials.
let storeError = null;

app.get("/api/health", async (req, res) => {
  const dataStore = store.usingMysql ? "mysql" : "json-file";
  if (storeError) return res.status(503).json({ ok: false, dataStore, error: storeError });
  res.json({ ok: true, dataStore });
});

// ---------- Generic tool documents (Issue Tree, MECE, Pyramid, SCQA, etc.) ----------
app.get(
  "/api/documents",
  requireAuth(),
  asyncRoute(async (req, res) => {
    const { type } = req.query;
    if (!type) return res.status(400).json({ error: "type query param is required" });
    const documents = await store.listDocuments(type, req.user.uid);
    res.json({ documents });
  })
);

app.post(
  "/api/documents",
  requireAuth(),
  asyncRoute(async (req, res) => {
    const { type, title, data } = req.body;
    if (!type) return res.status(400).json({ error: "type is required" });
    const doc = await store.createDocument({ userId: req.user.uid, type, title, data });
    res.status(201).json(doc);
  })
);

app.get(
  "/api/documents/:id",
  requireAuth(),
  asyncRoute(async (req, res) => {
    const doc = await store.getDocument(req.params.id, req.user.uid);
    if (!doc) return res.status(404).json({ error: "Not found" });
    res.json(doc);
  })
);

app.patch(
  "/api/documents/:id",
  requireAuth(),
  asyncRoute(async (req, res) => {
    const doc = await store.updateDocument(req.params.id, req.user.uid, req.body);
    if (!doc) return res.status(404).json({ error: "Not found" });
    res.json(doc);
  })
);

app.delete(
  "/api/documents/:id",
  requireAuth(),
  asyncRoute(async (req, res) => {
    await store.deleteDocument(req.params.id, req.user.uid);
    res.status(204).end();
  })
);

// ---------- AI-assist (draft, coach, narrative, recommend) ----------
app.use("/api/ai", aiRouter);

// ---------- Billing (PayPal subscriptions) ----------
app.use("/api/billing", billingRouter);

// ---------- Account (terms acceptance, account deletion) ----------
app.use("/api/account", accountRouter);

// ---------- Serve the built React app (production) ----------
// In local dev, Vite runs its own server on :5173 and proxies /api here, so this
// block only matters once `client/dist` exists (i.e. after `npm run build`).
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  // SPA fallback: any non-API route serves index.html so React Router can
  // handle client-side routes like /workshop/3 or /dashboard/3 on refresh.
  app.get(/^\/(?!api).*/, (req, res) => {
    res.sendFile(path.join(CLIENT_DIST, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res
      .status(200)
      .send(
        "Principle Pitch API is running, but client/dist was not found. Run `npm run build` to build the frontend."
      );
  });
}

// Basic error handler so a failed DB query returns JSON, not a stack trace.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

// If the database can't be reached, keep serving (health says why) and retry
// every 30 s, instead of exiting and leaving the host to show a bare 503.
async function initStore() {
  try {
    await store.init();
    if (storeError) console.log("Data store ready after retry");
    storeError = null;
  } catch (err) {
    storeError = String(err?.code || err?.name || "INIT_FAILED").replace(/[^A-Z0-9_]/gi, "").slice(0, 60);
    console.error(`Data store not ready (${storeError}); retrying in 30 s:`, err?.message);
    setTimeout(initStore, 30_000).unref();
  }
}

async function start() {
  await initStore();
  app.listen(PORT, () => {
    console.log(
      `Principle Pitch listening on http://localhost:${PORT} (data store: ${
        store.usingMysql ? "MySQL" : "JSON file"
      })`
    );
  });
}

start().catch((err) => {
  console.error("Failed to start Principle Pitch server:", err);
  process.exit(1);
});
