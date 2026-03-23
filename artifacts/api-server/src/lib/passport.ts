import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as FacebookStrategy } from "passport-facebook";
import { Strategy as TwitterOAuth2Strategy } from "@superfaceai/passport-twitter-oauth2";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, adminRolesTable } from "@workspace/db/schema";
import { count, eq } from "drizzle-orm";
import { logger } from "./logger";

async function maybeGrantFirstUserSuperAdmin(userId: number): Promise<void> {
  try {
    const [{ total }] = await db.select({ total: count() }).from(usersTable);
    if (Number(total) === 1) {
      await db.insert(adminRolesTable).values({ userId, role: "super_admin" }).onConflictDoNothing();
    }
  } catch (_) {}
}

passport.serializeUser((user: Express.User, done) => {
  done(null, (user as { id: number }).id);
});

passport.deserializeUser(async (id: number, done) => {
  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, id));
    if (!user || user.plan === "banned") {
      return done(null, false);
    }
    done(null, user);
  } catch (err) {
    done(err);
  }
});

passport.use(
  new LocalStrategy(
    { usernameField: "email" },
    async (email, password, done) => {
      try {
        const [user] = await db
          .select()
          .from(usersTable)
          .where(eq(usersTable.email, email));
        if (!user || !user.passwordHash) {
          return done(null, false, { message: "Invalid credentials" });
        }
        if (user.plan === "banned") {
          return done(null, false, { message: "Account suspended. Please contact support." });
        }
        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
          return done(null, false, { message: "Invalid credentials" });
        }
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const FACEBOOK_APP_ID = process.env.FACEBOOK_APP_ID;
const FACEBOOK_APP_SECRET = process.env.FACEBOOK_APP_SECRET;
const TWITTER_CLIENT_ID = process.env.TWITTER_CLIENT_ID;
const TWITTER_CLIENT_SECRET = process.env.TWITTER_CLIENT_SECRET;

const BASE_URL = process.env.REPLIT_DEV_DOMAIN
  ? `https://${process.env.REPLIT_DEV_DOMAIN}`
  : process.env.REPLIT_DOMAINS
  ? `https://${process.env.REPLIT_DOMAINS.split(",")[0].trim()}`
  : process.env.BASE_URL ?? "http://localhost:5000";

if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        callbackURL: `${BASE_URL}/api/auth/google/callback`,
        scope: ["profile", "email"],
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          const avatarUrl = profile.photos?.[0]?.value;
          const displayName = profile.displayName ?? email ?? "User";

          let [user] = await db
            .select()
            .from(usersTable)
            .where(eq(usersTable.googleId, profile.id));

          if (!user && email) {
            [user] = await db
              .select()
              .from(usersTable)
              .where(eq(usersTable.email, email));
            if (user) {
              [user] = await db
                .update(usersTable)
                .set({ googleId: profile.id })
                .where(eq(usersTable.id, user.id))
                .returning();
            }
          }

          if (!user) {
            [user] = await db
              .insert(usersTable)
              .values({
                googleId: profile.id,
                email: email ?? null,
                displayName,
                avatarUrl: avatarUrl ?? null,
              })
              .returning();
            await maybeGrantFirstUserSuperAdmin(user.id);
          }

          return done(null, user);
        } catch (err) {
          return done(err as Error);
        }
      }
    )
  );
} else {
  logger.warn("Google OAuth not configured (GOOGLE_CLIENT_ID/SECRET missing)");
}

if (FACEBOOK_APP_ID && FACEBOOK_APP_SECRET) {
  passport.use(
    new FacebookStrategy(
      {
        clientID: FACEBOOK_APP_ID,
        clientSecret: FACEBOOK_APP_SECRET,
        callbackURL: `${BASE_URL}/api/auth/facebook/callback`,
        profileFields: ["id", "displayName", "photos", "email"],
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          const avatarUrl = profile.photos?.[0]?.value;
          const displayName = profile.displayName ?? email ?? "User";

          let [user] = await db
            .select()
            .from(usersTable)
            .where(eq(usersTable.facebookId, profile.id));

          if (!user && email) {
            [user] = await db
              .select()
              .from(usersTable)
              .where(eq(usersTable.email, email));
            if (user) {
              [user] = await db
                .update(usersTable)
                .set({ facebookId: profile.id })
                .where(eq(usersTable.id, user.id))
                .returning();
            }
          }

          if (!user) {
            [user] = await db
              .insert(usersTable)
              .values({
                facebookId: profile.id,
                email: email ?? null,
                displayName,
                avatarUrl: avatarUrl ?? null,
              })
              .returning();
            await maybeGrantFirstUserSuperAdmin(user.id);
          }

          return done(null, user);
        } catch (err) {
          return done(err as Error);
        }
      }
    )
  );
} else {
  logger.warn("Facebook OAuth not configured (FACEBOOK_APP_ID/SECRET missing)");
}

if (TWITTER_CLIENT_ID && TWITTER_CLIENT_SECRET) {
  passport.use(
    new TwitterOAuth2Strategy(
      {
        clientType: "confidential",
        clientID: TWITTER_CLIENT_ID,
        clientSecret: TWITTER_CLIENT_SECRET,
        callbackURL: `${BASE_URL}/api/auth/twitter/callback`,
      },
      async (_accessToken: string, _refreshToken: string, profile: { id: string; displayName?: string; username?: string; photos?: Array<{ value: string }>; emails?: Array<{ value: string }> }, done: (err: Error | null, user?: Express.User | false) => void) => {
        try {
          const email = profile.emails?.[0]?.value;
          const avatarUrl = profile.photos?.[0]?.value ?? null;
          const displayName = profile.displayName ?? profile.username ?? "User";

          let [user] = await db
            .select()
            .from(usersTable)
            .where(eq(usersTable.twitterId, profile.id));

          if (!user && email) {
            [user] = await db
              .select()
              .from(usersTable)
              .where(eq(usersTable.email, email));
            if (user) {
              [user] = await db
                .update(usersTable)
                .set({ twitterId: profile.id })
                .where(eq(usersTable.id, user.id))
                .returning();
            }
          }

          if (!user) {
            [user] = await db
              .insert(usersTable)
              .values({
                twitterId: profile.id,
                email: email ?? null,
                displayName,
                avatarUrl,
              })
              .returning();
            await maybeGrantFirstUserSuperAdmin(user.id);
          }

          return done(null, user);
        } catch (err) {
          return done(err as Error);
        }
      }
    )
  );
} else {
  logger.warn(
    "Twitter/X OAuth2 not configured (TWITTER_CLIENT_ID/SECRET missing)"
  );
}

export default passport;
