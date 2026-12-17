// Account routes: record acceptance of the Terms and Privacy Policy, and
// delete an account's data. Firebase holds the sign-in itself; the client
// deletes that after this API has removed everything we store.
import express from "express";
import { requireAuth } from "./auth.js";
import * as store from "./store.js";
import * as paypal from "./paypal.js";
import { TERMS_VERSION } from "./legal.js";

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

// Deletes everything stored for this account. A live PayPal subscription is
// cancelled first, so a deleted account can't go on being charged; if that
// fails, nothing is deleted.
router.delete("/", requireAuth(), async (req, res, next) => {
  try {
    const sub = await store.getSubscription(req.user.uid);
    if (sub?.paypalSubscriptionId && sub.status === "active") {
      try {
        await paypal.cancelSubscription(sub.paypalSubscriptionId, "Account deleted by customer");
      } catch (err) {
        console.error("Account deletion: PayPal cancel failed", err.message);
        return res.status(502).json({
          error: "We couldn't cancel your PayPal subscription, so nothing was deleted. Try again, or email hello@principlepitch.com.",
        });
      }
    }
    const deleted = await store.deleteUserData(req.user.uid);
    console.log(`Account data deleted for ${req.user.uid}`, deleted);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
