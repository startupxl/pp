// Account routes: record acceptance of the Terms and Privacy Policy, give
// people a copy of their data, and delete it. Firebase holds the sign-in itself; the client
// deletes that after this API has removed everything we store.
import express from "express";
import { requireAuth, requireRecentSignIn } from "./auth.js";
import * as store from "./store.js";
import * as paypal from "./paypal.js";
import { TERMS_VERSION } from "./legal.js";
import { limitPerMinute } from "./limits.js";

const router = express.Router();

router.post("/consent", requireAuth(), async (req, res, next) => {
  try {
    const method = ["signup", "google"].includes(req.body?.method) ? req.body.method : "signup";
    if (req.body?.termsVersion !== TERMS_VERSION) {
      return res.status(409).json({ error: "These terms are out of date. Reload the page and try again.", termsVersion: TERMS_VERSION });
    }
    const consent = await store.recordConsent({ userId: req.user.uid, termsVersion: TERMS_VERSION, method });
    res.status(201).json({ termsVersion: consent.termsVersion });
  } catch (err) {
    next(err);
  }
});

// Everything we store about the person, as one file they can keep or take elsewhere.
router.get("/export", requireAuth(), limitPerMinute("export", 5), async (req, res, next) => {
  try {
    const { uid, email, name } = req.user;
    const data = await store.exportUserData(uid);
    res.set("Content-Disposition", `attachment; filename="principle-pitch-data-${new Date().toISOString().slice(0, 10)}.json"`);
    res.json({ exportedAt: new Date().toISOString(), account: { userId: uid, email, name }, ...data });
  } catch (err) {
    next(err);
  }
});

// PayPal keeps charging an active subscription, and retries a suspended one.
const STILL_BILLED = ["active", "suspended"];

/** Cancels in PayPal. One that has already ended there is fine; anything else throws. */
async function stopPayments(subscriptionId) {
  try {
    await paypal.cancelSubscription(subscriptionId, "Account deleted by customer");
  } catch (err) {
    const now = err.status === 404 ? "GONE" : (await paypal.getSubscription(subscriptionId).catch(() => null))?.status;
    if (!["GONE", "CANCELLED", "EXPIRED"].includes(now)) throw err;
  }
}

// Deletes everything stored for this account. A live PayPal subscription is
// cancelled first, so a deleted account can't go on being charged; if that
// fails, nothing is deleted.
router.delete("/", requireAuth(), requireRecentSignIn, async (req, res, next) => {
  try {
    const sub = await store.getSubscription(req.user.uid);
    if (sub?.paypalSubscriptionId && STILL_BILLED.includes(sub.status)) {
      try {
        await stopPayments(sub.paypalSubscriptionId);
      } catch (err) {
        console.error("Account deletion: PayPal cancel failed", err.message);
        return res.status(502).json({
          error: "We couldn't cancel your PayPal subscription, so nothing was deleted. Try again, or email hello@principlepitch.com.",
        });
      }
    }
    const deleted = await store.deleteUserData(req.user.uid);
    console.log("Account data deleted", deleted); // no id: the log outlives the account
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
