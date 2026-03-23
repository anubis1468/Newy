import { Router, type IRouter } from "express";
import passport from "passport";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, adminRolesTable } from "@workspace/db/schema";
import { eq, count } from "drizzle-orm";
import type { User } from "@workspace/db/schema";

const router: IRouter = Router();

function formatUser(user: User) {
  return {
    id: user.id,
    email: user.email ?? null,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl ?? null,
    plan: user.plan as "free" | "supersurge",
    hasGoogleId: Boolean(user.googleId),
    hasFacebookId: Boolean(user.facebookId),
    hasTwitterId: Boolean(user.twitterId),
    persona: user.persona ?? null,
    language: user.language ?? null,
    birthYear: user.birthYear ?? null,
    stripeCustomerId: user.stripeCustomerId ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const { email, password, displayName } = req.body;
  if (!email || !password || !displayName) {
    res.status(400).json({ error: "Email, password, and display name are required" });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: "Password must be at least 8 characters" });
    return;
  }

  const [existing] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email));
  if (existing) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [user] = await db
    .insert(usersTable)
    .values({ email, passwordHash, displayName })
    .returning();

  const [{ total }] = await db.select({ total: count() }).from(usersTable);
  if (total === 1) {
    await db.insert(adminRolesTable).values({ userId: user.id, role: "super_admin" });
  }

  await new Promise<void>((resolve, reject) => {
    req.login(user, (err) => (err ? reject(err) : resolve()));
  });

  res.status(201).json(formatUser(user));
});

router.post("/auth/login", (req, res, next): void => {
  passport.authenticate(
    "local",
    (err: Error | null, user: User | false, info: { message?: string }) => {
      if (err) return next(err);
      if (!user) {
        res.status(401).json({ error: info?.message ?? "Invalid credentials" });
        return;
      }
      req.login(user, async (loginErr) => {
        if (loginErr) return next(loginErr);
        try {
          await db.update(usersTable).set({ lastActiveAt: new Date() }).where(eq(usersTable.id, user.id));
        } catch (_) {}
        res.json(formatUser(user));
      });
    }
  )(req, res, next);
});

router.post("/auth/logout", (req, res, next): void => {
  req.logout((err) => {
    if (err) return next(err);
    res.json({ message: "Logged out" });
  });
});

router.get("/auth/me", (req, res): void => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  res.json(formatUser(req.user as User));
});

router.patch("/auth/me/persona", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = req.user as User;
  const { persona } = req.body;
  const [updated] = await db
    .update(usersTable)
    .set({ persona: persona ?? null })
    .where(eq(usersTable.id, user.id))
    .returning();
  res.json(formatUser(updated));
});

router.patch("/auth/me/profile", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = req.user as User;
  const { displayName, avatarUrl, language, birthYear } = req.body;
  const updates: Partial<typeof usersTable.$inferInsert> = {};
  if (displayName !== undefined) updates.displayName = displayName;
  if (avatarUrl !== undefined) updates.avatarUrl = avatarUrl;
  if (language !== undefined) updates.language = language;
  if (birthYear !== undefined) updates.birthYear = birthYear;
  const [updated] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, user.id))
    .returning();
  res.json(formatUser(updated));
});

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const FACEBOOK_APP_ID = process.env.FACEBOOK_APP_ID;
const FACEBOOK_APP_SECRET = process.env.FACEBOOK_APP_SECRET;
const TWITTER_CLIENT_ID = process.env.TWITTER_CLIENT_ID;
const TWITTER_CLIENT_SECRET = process.env.TWITTER_CLIENT_SECRET;

const googleEnabled = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);
const facebookEnabled = Boolean(FACEBOOK_APP_ID && FACEBOOK_APP_SECRET);
const twitterEnabled = Boolean(TWITTER_CLIENT_ID && TWITTER_CLIENT_SECRET);

if (googleEnabled) {
  router.get(
    "/auth/google",
    passport.authenticate("google", { scope: ["profile", "email"] })
  );
  router.get(
    "/auth/google/callback",
    passport.authenticate("google", { failureRedirect: "/login?error=google" }),
    (_req, res): void => {
      res.redirect("/chat");
    }
  );
}

if (facebookEnabled) {
  router.get(
    "/auth/facebook",
    passport.authenticate("facebook", { scope: ["email", "public_profile"] })
  );
  router.get(
    "/auth/facebook/callback",
    passport.authenticate("facebook", {
      failureRedirect: "/login?error=facebook",
    }),
    (_req, res): void => {
      res.redirect("/chat");
    }
  );
}

if (twitterEnabled) {
  router.get(
    "/auth/twitter",
    passport.authenticate("twitter", {
      scope: ["tweet.read", "users.read", "offline.access"],
    })
  );
  router.get(
    "/auth/twitter/callback",
    passport.authenticate("twitter", {
      failureRedirect: "/login?error=twitter",
    }),
    (_req, res): void => {
      res.redirect("/chat");
    }
  );
}

router.get("/auth/providers", (_req, res): void => {
  res.json({
    google: googleEnabled,
    facebook: facebookEnabled,
    twitter: twitterEnabled,
  });
});

export default router;
