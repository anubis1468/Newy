import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";
import router from "./routes";
import { logger } from "./lib/logger";
import passportLib from "./lib/passport";

const PgSession = connectPgSimple(session);

const pgPool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const app: Express = express();

app.set("trust proxy", 1);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

const allowedOrigins = new Set<string>(
  [
    process.env.REPLIT_DEV_DOMAIN
      ? `https://${process.env.REPLIT_DEV_DOMAIN}`
      : null,
    // Production domains from Replit (comma-separated list)
    ...(process.env.REPLIT_DOMAINS
      ? process.env.REPLIT_DOMAINS.split(",").map((d) => `https://${d.trim()}`)
      : []),
    process.env.FRONTEND_ORIGIN ?? null,
    "http://localhost:5173",
    "http://localhost:3000",
    "http://localhost:8080",
  ].filter(Boolean) as string[]
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin '${origin}' not allowed`));
      }
    },
    credentials: true,
  })
);

app.use(
  session({
    store: new PgSession({
      pool: pgPool,
      tableName: "user_sessions",
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET ?? (() => {
      const s = require("crypto").randomBytes(32).toString("hex");
      logger.warn("SESSION_SECRET not set — using ephemeral secret. Sessions will not survive restarts.");
      return s;
    })(),
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 30 * 24 * 60 * 60 * 1000,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    },
  })
);

app.use(passportLib.initialize());
app.use(passportLib.session());

app.use("/api/billing/webhook", express.raw({ type: "application/json" }));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// CSRF protection: validate Origin for all mutating requests except Stripe webhook
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
app.use((req, res, next) => {
  if (SAFE_METHODS.has(req.method) || req.path === "/billing/webhook") {
    return next();
  }
  const origin = req.headers.origin;
  if (!origin) {
    // Same-origin browser requests (no Origin header) are allowed
    // Requests from curl/server-side with no origin also allowed
    return next();
  }
  if (allowedOrigins.has(origin)) {
    return next();
  }
  res.status(403).json({ error: "CSRF check failed: origin not allowed" });
});

app.use("/api", router);

export default app;
