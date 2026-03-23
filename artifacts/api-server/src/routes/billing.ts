import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable, type User } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  const Stripe = require("stripe");
  return new Stripe(key, { apiVersion: "2025-05-28.basil" });
}

router.post("/billing/create-checkout", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const stripe = getStripe();
  if (!stripe) {
    res.status(503).json({ error: "Stripe is not configured. Add STRIPE_SECRET_KEY to enable billing." });
    return;
  }

  const priceId = process.env.STRIPE_SUPERSURGE_PRICE_ID;
  if (!priceId) {
    res.status(503).json({ error: "STRIPE_SUPERSURGE_PRICE_ID not configured." });
    return;
  }

  const user = req.user as User;
  const baseUrl = process.env.REPLIT_DEV_DOMAIN
    ? `https://${process.env.REPLIT_DEV_DOMAIN}`
    : process.env.BASE_URL ?? "http://localhost:5000";

  try {
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email ?? undefined,
        metadata: { userId: String(user.id) },
      });
      customerId = customer.id;
      await db
        .update(usersTable)
        .set({ stripeCustomerId: customerId })
        .where(eq(usersTable.id, user.id));
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${baseUrl}/chat?upgraded=1`,
      cancel_url: `${baseUrl}/chat`,
    });

    res.json({ url: session.url });
  } catch (err) {
    logger.error({ err }, "Stripe checkout error");
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

router.post("/billing/portal", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const stripe = getStripe();
  if (!stripe) {
    res.status(503).json({ error: "Stripe is not configured." });
    return;
  }

  const user = req.user as User;
  if (!user.stripeCustomerId) {
    res.status(400).json({ error: "No billing account found" });
    return;
  }

  const baseUrl = process.env.REPLIT_DEV_DOMAIN
    ? `https://${process.env.REPLIT_DEV_DOMAIN}`
    : process.env.BASE_URL ?? "http://localhost:5000";

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${baseUrl}/chat`,
    });
    res.json({ url: session.url });
  } catch (err) {
    logger.error({ err }, "Stripe portal error");
    res.status(500).json({ error: "Failed to create billing portal session" });
  }
});

router.post("/billing/webhook", async (req, res): Promise<void> => {
  const stripe = getStripe();
  if (!stripe) {
    res.status(200).json({ message: "Stripe not configured" });
    return;
  }

  const sig = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret || !sig) {
    res.status(200).json({ message: "Webhook not configured" });
    return;
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    logger.error({ err }, "Stripe webhook signature verification failed");
    res.status(400).json({ error: "Invalid signature" });
    return;
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as { customer: string; status: string };
        const customerId = sub.customer;
        const plan = sub.status === "active" ? "supersurge" : "free";
        await db
          .update(usersTable)
          .set({ plan })
          .where(eq(usersTable.stripeCustomerId, customerId));
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as { customer: string };
        await db
          .update(usersTable)
          .set({ plan: "free" })
          .where(eq(usersTable.stripeCustomerId, sub.customer));
        break;
      }
    }
    res.json({ message: "Handled" });
  } catch (err) {
    logger.error({ err }, "Stripe webhook handler error");
    res.status(500).json({ error: "Webhook handler error" });
  }
});

export default router;
