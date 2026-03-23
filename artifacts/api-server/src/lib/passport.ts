import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as FacebookStrategy } from "passport-facebook";
import { Strategy as TwitterStrategy } from "passport-twitter";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

passport.serializeUser((user: Express.User, done) => {
  done(null, (user as { id: number }).id);
});

passport.deserializeUser(async (id: number, done) => {
  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, id));
    done(null, user || false);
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
const TWITTER_CONSUMER_KEY = process.env.TWITTER_CONSUMER_KEY;
const TWITTER_CONSUMER_SECRET = process.env.TWITTER_CONSUMER_SECRET;

const BASE_URL = process.env.REPLIT_DEV_DOMAIN
  ? `https://${process.env.REPLIT_DEV_DOMAIN}`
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

if (TWITTER_CONSUMER_KEY && TWITTER_CONSUMER_SECRET) {
  passport.use(
    new TwitterStrategy(
      {
        consumerKey: TWITTER_CONSUMER_KEY,
        consumerSecret: TWITTER_CONSUMER_SECRET,
        callbackURL: `${BASE_URL}/api/auth/twitter/callback`,
        includeEmail: true,
      },
      async (_token, _tokenSecret, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          const avatarUrl =
            profile.photos?.[0]?.value?.replace("_normal", "") ?? null;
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
    "Twitter/X OAuth not configured (TWITTER_CONSUMER_KEY/SECRET missing)"
  );
}

export default passport;
