// server/_core/index.ts
import "dotenv/config";
import { createServer } from "http";
import net from "net";

// server/_core/vite.ts
import express from "express";
import fs2 from "fs";
import { nanoid } from "nanoid";
import path2 from "path";
import { createServer as createViteServer } from "vite";

// vite.config.ts
import { jsxLocPlugin } from "@builder.io/vite-plugin-jsx-loc";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import { vitePluginManusRuntime } from "vite-plugin-manus-runtime";
var PROJECT_ROOT = import.meta.dirname;
var LOG_DIR = path.join(PROJECT_ROOT, ".manus-logs");
var MAX_LOG_SIZE_BYTES = 1 * 1024 * 1024;
var TRIM_TARGET_BYTES = Math.floor(MAX_LOG_SIZE_BYTES * 0.6);
function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}
function trimLogFile(logPath, maxSize) {
  try {
    if (!fs.existsSync(logPath) || fs.statSync(logPath).size <= maxSize) {
      return;
    }
    const lines = fs.readFileSync(logPath, "utf-8").split("\n");
    const keptLines = [];
    let keptBytes = 0;
    const targetSize = TRIM_TARGET_BYTES;
    for (let i = lines.length - 1; i >= 0; i--) {
      const lineBytes = Buffer.byteLength(`${lines[i]}
`, "utf-8");
      if (keptBytes + lineBytes > targetSize) break;
      keptLines.unshift(lines[i]);
      keptBytes += lineBytes;
    }
    fs.writeFileSync(logPath, keptLines.join("\n"), "utf-8");
  } catch {
  }
}
function writeToLogFile(source, entries) {
  if (entries.length === 0) return;
  ensureLogDir();
  const logPath = path.join(LOG_DIR, `${source}.log`);
  const lines = entries.map((entry) => {
    const ts = (/* @__PURE__ */ new Date()).toISOString();
    return `[${ts}] ${JSON.stringify(entry)}`;
  });
  fs.appendFileSync(logPath, `${lines.join("\n")}
`, "utf-8");
  trimLogFile(logPath, MAX_LOG_SIZE_BYTES);
}
function vitePluginManusDebugCollector() {
  return {
    name: "manus-debug-collector",
    transformIndexHtml(html) {
      if (process.env.NODE_ENV === "production") {
        return html;
      }
      return {
        html,
        tags: [
          {
            tag: "script",
            attrs: {
              src: "/__manus__/debug-collector.js",
              defer: true
            },
            injectTo: "head"
          }
        ]
      };
    },
    configureServer(server) {
      server.middlewares.use("/__manus__/logs", (req, res, next) => {
        if (req.method !== "POST") {
          return next();
        }
        const handlePayload = (payload) => {
          if (payload.consoleLogs?.length > 0) {
            writeToLogFile("browserConsole", payload.consoleLogs);
          }
          if (payload.networkRequests?.length > 0) {
            writeToLogFile("networkRequests", payload.networkRequests);
          }
          if (payload.sessionEvents?.length > 0) {
            writeToLogFile("sessionReplay", payload.sessionEvents);
          }
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ success: true }));
        };
        const reqBody = req.body;
        if (reqBody && typeof reqBody === "object") {
          try {
            handlePayload(reqBody);
          } catch (e) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: String(e) }));
          }
          return;
        }
        let body = "";
        req.on("data", (chunk) => {
          body += chunk.toString();
        });
        req.on("end", () => {
          try {
            const payload = JSON.parse(body);
            handlePayload(payload);
          } catch (e) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: String(e) }));
          }
        });
      });
    }
  };
}
var manusRuntime = { ...vitePluginManusRuntime(), apply: "serve" };
var plugins = [react(), tailwindcss(), jsxLocPlugin(), manusRuntime, vitePluginManusDebugCollector()];
var vite_config_default = defineConfig({
  plugins,
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    host: true,
    allowedHosts: [
      ".manuspre.computer",
      ".manus.computer",
      ".manus-asia.computer",
      ".manuscomputer.ai",
      ".manusvm.computer",
      "localhost",
      "127.0.0.1"
    ],
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/_core/vite.ts
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );
      let template = await fs2.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = process.env.NODE_ENV === "development" ? path2.resolve(import.meta.dirname, "../..", "dist", "public") : path2.resolve(import.meta.dirname, "public");
  if (!fs2.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/_core/app.ts
import "dotenv/config";
import express2 from "express";
import path3 from "path";
import { createExpressMiddleware } from "@trpc/server/adapters/express";

// shared/const.ts
var COOKIE_NAME = "app_session_id";
var ONE_YEAR_MS = 1e3 * 60 * 60 * 24 * 365;
var AXIOS_TIMEOUT_MS = 3e4;
var UNAUTHED_ERR_MSG = "Please login (10001)";
var NOT_ADMIN_ERR_MSG = "You do not have required permission (10002)";
var OAUTH_STATE_COOKIE = "__Host-oauth_state";
var decodeOAuthState = (state) => {
  let decoded;
  try {
    decoded = atob(state);
  } catch {
    return { redirectUri: "" };
  }
  try {
    const parsed = JSON.parse(decoded);
    if (parsed && typeof parsed.redirectUri === "string") return parsed;
  } catch {
  }
  return { redirectUri: decoded };
};

// server/_core/oauth.ts
import { parse as parseCookieHeader2 } from "cookie";

// server/db.ts
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";

// drizzle/schema.ts
import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";
var users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull()
});
var leadSubmissions = mysqlTable("lead_submissions", {
  id: int("id").autoincrement().primaryKey(),
  requestType: mysqlEnum("requestType", ["quote", "visit"]).notNull(),
  projectType: text("projectType"),
  category: text("category"),
  location: text("location"),
  size: text("size"),
  plans: text("plans"),
  start: text("start"),
  budget: text("budget"),
  name: text("name").notNull(),
  contact: text("contact").notNull(),
  reason: text("reason"),
  preferredDate: text("preferredDate"),
  summary: text("summary"),
  createdAt: timestamp("createdAt").defaultNow().notNull()
});

// server/_core/env.ts
var ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? ""
};

// server/db.ts
var _db = null;
async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}
async function upsertUser(user) {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }
  const values = { openId: user.openId };
  const updateSet = {};
  const textFields = ["name", "email", "loginMethod"];
  for (const field of textFields) {
    const value = user[field];
    if (value !== void 0) {
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    }
  }
  if (user.lastSignedIn !== void 0) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== void 0) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = /* @__PURE__ */ new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = /* @__PURE__ */ new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}
async function getUserByOpenId(openId) {
  const db = await getDb();
  if (!db) return void 0;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : void 0;
}
async function createLeadSubmission(lead) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot save lead: database not available");
    return { saved: false };
  }
  await db.insert(leadSubmissions).values(lead);
  return { saved: true };
}

// server/_core/cookies.ts
function isSecureRequest(req) {
  if (req.protocol === "https") return true;
  const forwardedProto = req.headers["x-forwarded-proto"];
  if (!forwardedProto) return false;
  const protoList = Array.isArray(forwardedProto) ? forwardedProto : forwardedProto.split(",");
  return protoList.some((proto) => proto.trim().toLowerCase() === "https");
}
function getSessionCookieOptions(req) {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "none",
    secure: isSecureRequest(req)
  };
}

// shared/_core/errors.ts
var HttpError = class extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "HttpError";
  }
};
var ForbiddenError = (msg) => new HttpError(403, msg);

// server/_core/sdk.ts
import axios from "axios";
import { parse as parseCookieHeader } from "cookie";
import { SignJWT, jwtVerify } from "jose";
var isNonEmptyString = (value) => typeof value === "string" && value.length > 0;
var EXCHANGE_TOKEN_PATH = `/webdev.v1.WebDevAuthPublicService/ExchangeToken`;
var GET_USER_INFO_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfo`;
var GET_USER_INFO_WITH_JWT_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfoWithJwt`;
var OAuthService = class {
  constructor(client) {
    this.client = client;
    console.log("[OAuth] Initialized with baseURL:", ENV.oAuthServerUrl);
    if (!ENV.oAuthServerUrl) {
      console.error(
        "[OAuth] ERROR: OAUTH_SERVER_URL is not configured! Set OAUTH_SERVER_URL environment variable."
      );
    }
  }
  decodeState(state) {
    return decodeOAuthState(state).redirectUri;
  }
  async getTokenByCode(code, state) {
    const payload = {
      clientId: ENV.appId,
      grantType: "authorization_code",
      code,
      redirectUri: this.decodeState(state)
    };
    const { data } = await this.client.post(
      EXCHANGE_TOKEN_PATH,
      payload
    );
    return data;
  }
  async getUserInfoByToken(token) {
    const { data } = await this.client.post(
      GET_USER_INFO_PATH,
      {
        accessToken: token.accessToken
      }
    );
    return data;
  }
};
var createOAuthHttpClient = () => axios.create({
  baseURL: ENV.oAuthServerUrl,
  timeout: AXIOS_TIMEOUT_MS
});
var SDKServer = class {
  client;
  oauthService;
  constructor(client = createOAuthHttpClient()) {
    this.client = client;
    this.oauthService = new OAuthService(this.client);
  }
  deriveLoginMethod(platforms, fallback) {
    if (fallback && fallback.length > 0) return fallback;
    if (!Array.isArray(platforms) || platforms.length === 0) return null;
    const set = new Set(
      platforms.filter((p) => typeof p === "string")
    );
    if (set.has("REGISTERED_PLATFORM_EMAIL")) return "email";
    if (set.has("REGISTERED_PLATFORM_GOOGLE")) return "google";
    if (set.has("REGISTERED_PLATFORM_APPLE")) return "apple";
    if (set.has("REGISTERED_PLATFORM_MICROSOFT") || set.has("REGISTERED_PLATFORM_AZURE"))
      return "microsoft";
    if (set.has("REGISTERED_PLATFORM_GITHUB")) return "github";
    const first = Array.from(set)[0];
    return first ? first.toLowerCase() : null;
  }
  /**
   * Exchange OAuth authorization code for access token
   * @example
   * const tokenResponse = await sdk.exchangeCodeForToken(code, state);
   */
  async exchangeCodeForToken(code, state) {
    return this.oauthService.getTokenByCode(code, state);
  }
  /**
   * Get user information using access token
   * @example
   * const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
   */
  async getUserInfo(accessToken) {
    const data = await this.oauthService.getUserInfoByToken({
      accessToken
    });
    const loginMethod = this.deriveLoginMethod(
      data?.platforms,
      data?.platform ?? data.platform ?? null
    );
    return {
      ...data,
      platform: loginMethod,
      loginMethod
    };
  }
  parseCookies(cookieHeader) {
    if (!cookieHeader) {
      return /* @__PURE__ */ new Map();
    }
    const parsed = parseCookieHeader(cookieHeader);
    return new Map(Object.entries(parsed));
  }
  getSessionSecret() {
    const secret = ENV.cookieSecret;
    return new TextEncoder().encode(secret);
  }
  /**
   * Create a session token for a Manus user openId
   * @example
   * const sessionToken = await sdk.createSessionToken(userInfo.openId);
   */
  async createSessionToken(openId, options = {}) {
    return this.signSession(
      {
        openId,
        appId: ENV.appId,
        name: options.name || ""
      },
      options
    );
  }
  async signSession(payload, options = {}) {
    const issuedAt = Date.now();
    const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
    const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1e3);
    const secretKey = this.getSessionSecret();
    return new SignJWT({
      openId: payload.openId,
      appId: payload.appId,
      name: payload.name
    }).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setExpirationTime(expirationSeconds).sign(secretKey);
  }
  async verifySession(cookieValue) {
    if (!cookieValue) {
      console.warn("[Auth] Missing session cookie");
      return null;
    }
    try {
      const secretKey = this.getSessionSecret();
      const { payload } = await jwtVerify(cookieValue, secretKey, {
        algorithms: ["HS256"]
      });
      const { openId, appId, name } = payload;
      if (!isNonEmptyString(openId) || !isNonEmptyString(appId) || !isNonEmptyString(name)) {
        console.warn("[Auth] Session payload missing required fields");
        return null;
      }
      return {
        openId,
        appId,
        name
      };
    } catch (error) {
      console.warn("[Auth] Session verification failed", String(error));
      return null;
    }
  }
  async getUserInfoWithJwt(jwtToken) {
    const payload = {
      jwtToken,
      projectId: ENV.appId
    };
    const { data } = await this.client.post(
      GET_USER_INFO_WITH_JWT_PATH,
      payload
    );
    const loginMethod = this.deriveLoginMethod(
      data?.platforms,
      data?.platform ?? data.platform ?? null
    );
    return {
      ...data,
      platform: loginMethod,
      loginMethod
    };
  }
  async authenticateRequest(req) {
    const cookies = this.parseCookies(req.headers.cookie);
    let sessionToken = cookies.get(COOKIE_NAME);
    if (!sessionToken) {
      const authHeader = req.headers.authorization;
      if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
        sessionToken = authHeader.slice(7);
      }
    }
    const session = await this.verifySession(sessionToken);
    if (!session) {
      throw ForbiddenError("Invalid session cookie");
    }
    if (session.openId.startsWith(CRON_OPEN_ID_PREFIX)) {
      const userInfo = await this.getUserInfoWithJwt(sessionToken ?? "");
      const taskUid = userInfo.taskUid ?? null;
      if (!taskUid) {
        throw ForbiddenError("Cron session missing task_uid");
      }
      return buildCronUser(userInfo);
    }
    const sessionUserId = session.openId;
    const signedInAt = /* @__PURE__ */ new Date();
    let user = await getUserByOpenId(sessionUserId);
    if (!user) {
      try {
        const userInfo = await this.getUserInfoWithJwt(sessionToken ?? "");
        await upsertUser({
          openId: userInfo.openId,
          name: userInfo.name || null,
          email: userInfo.email ?? null,
          loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
          lastSignedIn: signedInAt
        });
        user = await getUserByOpenId(userInfo.openId);
      } catch (error) {
        console.error("[Auth] Failed to sync user from OAuth:", error);
        throw ForbiddenError("Failed to sync user info");
      }
    }
    if (!user) {
      throw ForbiddenError("User not found");
    }
    await upsertUser({
      openId: user.openId,
      lastSignedIn: signedInAt
    });
    return user;
  }
};
var CRON_OPEN_ID_PREFIX = "cron_";
function buildCronUser(userInfo) {
  const now = /* @__PURE__ */ new Date();
  return {
    id: -1,
    openId: userInfo.openId,
    name: userInfo.name || "Manus Scheduled Task",
    email: null,
    loginMethod: null,
    role: "user",
    createdAt: now,
    updatedAt: now,
    lastSignedIn: now,
    taskUid: userInfo.taskUid ?? void 0,
    isCron: true
  };
}
var sdk = new SDKServer();

// server/_core/oauth.ts
function getQueryParam(req, key) {
  const value = req.query[key];
  return typeof value === "string" ? value : void 0;
}
function registerOAuthRoutes(app2) {
  app2.get("/api/oauth/callback", async (req, res) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");
    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }
    const { nonce } = decodeOAuthState(state);
    const expectedNonce = parseCookieHeader2(req.headers.cookie ?? "")[OAUTH_STATE_COOKIE];
    if (!nonce || nonce !== expectedNonce) {
      res.status(403).json({ error: "invalid oauth state" });
      return;
    }
    res.clearCookie(OAUTH_STATE_COOKIE, { path: "/", secure: true, sameSite: "none" });
    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }
      await upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: /* @__PURE__ */ new Date()
      });
      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: ONE_YEAR_MS
      });
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
      res.redirect(302, "/");
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}

// server/_core/storageProxy.ts
function registerStorageProxy(app2) {
  app2.get("/manus-storage/*", async (req, res) => {
    const key = req.params[0];
    if (!key) {
      res.status(400).send("Missing storage key");
      return;
    }
    if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
      res.status(500).send("Storage proxy not configured");
      return;
    }
    try {
      const forgeUrl = new URL(
        "v1/storage/presign/get",
        ENV.forgeApiUrl.replace(/\/+$/, "") + "/"
      );
      forgeUrl.searchParams.set("path", key);
      const forgeResp = await fetch(forgeUrl, {
        headers: { Authorization: `Bearer ${ENV.forgeApiKey}` }
      });
      if (!forgeResp.ok) {
        const body = await forgeResp.text().catch(() => "");
        console.error(`[StorageProxy] forge error: ${forgeResp.status} ${body}`);
        res.status(502).send("Storage backend error");
        return;
      }
      const { url } = await forgeResp.json();
      if (!url) {
        res.status(502).send("Empty signed URL from backend");
        return;
      }
      res.set("Cache-Control", "no-store");
      res.redirect(307, url);
    } catch (err) {
      console.error("[StorageProxy] failed:", err);
      res.status(502).send("Storage proxy error");
    }
  });
}

// server/routers.ts
import { z as z2 } from "zod";

// server/candidaturas.ts
import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { TRPCError } from "@trpc/server";
var PHOTO_BUCKET = "candidaturas-private";
var PHOTO_MAX_BYTES = 2 * 1024 * 1024;
var CURRICULUM_MAX_BYTES = 5 * 1024 * 1024;
var EMAIL_CODE_TTL_MS = 5 * 60 * 1e3;
var VERIFIED_UPLOAD_TTL_MS = 15 * 60 * 1e3;
var TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
var RESEND_EMAILS_URL = "https://api.resend.com/emails";
var LOOKUP_LIMIT = 8;
var LOOKUP_WINDOW_MS = 15 * 60 * 1e3;
var SUBMISSION_LIMIT = 5;
var SUBMISSION_WINDOW_MS = 60 * 60 * 1e3;
var attemptBuckets = /* @__PURE__ */ new Map();
function failUnavailable() {
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "O servi\xE7o de candidaturas est\xE1 temporariamente indispon\xEDvel." });
}
function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !/^https:\/\//i.test(url) || !key) failUnavailable();
  return { url, key };
}
function getTurnstileSiteKey() {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || process.env.TURNSTILE_SITE_KEY || null;
}
function getPublicCandidatureConfig() {
  const siteKey = getTurnstileSiteKey();
  const commonConfigAvailable = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY) && siteKey && process.env.TURNSTILE_SECRET_KEY
  );
  return {
    submitAvailable: commonConfigAvailable && Boolean(process.env.RESEND_API_KEY),
    lookupAvailable: commonConfigAvailable,
    captchaSiteKey: commonConfigAvailable ? siteKey : null
  };
}
function generateTrackingCode() {
  return `LB-${randomBytes(10).toString("hex").toUpperCase()}`;
}
function hashTrackingCode(code) {
  return createHash("sha256").update(code.trim().toUpperCase(), "utf8").digest("hex");
}
function codeMatchesHash(code, expectedHash) {
  const actual = Buffer.from(hashTrackingCode(code), "hex");
  let expected;
  try {
    expected = Buffer.from(expectedHash, "hex");
  } catch {
    return false;
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
function hashEmailVerificationCode(challengeId, email, code) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!secret) failUnavailable();
  return createHmac("sha256", secret).update(`${challengeId}\0${email}\0${code}`, "utf8").digest("hex");
}
function emailVerificationCodeMatches(code, record) {
  const actual = Buffer.from(hashEmailVerificationCode(record.id, record.email, code), "hex");
  const expected = Buffer.from(record.code_hash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
function parsePhotoDataUrl(dataUrl) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) throw new TRPCError({ code: "BAD_REQUEST", message: "Envie uma fotografia JPG, PNG ou WebP v\xE1lida." });
  const mimeType = match[1];
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > PHOTO_MAX_BYTES) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "A fotografia tem de ter, no m\xE1ximo, 2 MB." });
  }
  const isJpeg = bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const isPng = bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isWebp = bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  const matchesMime = mimeType === "image/jpeg" && isJpeg || mimeType === "image/png" && isPng || mimeType === "image/webp" && isWebp;
  if (!matchesMime) throw new TRPCError({ code: "BAD_REQUEST", message: "O conte\xFAdo do ficheiro n\xE3o corresponde a uma fotografia JPG, PNG ou WebP." });
  return { bytes, mimeType, extension: mimeType === "image/jpeg" ? "jpg" : mimeType === "image/png" ? "png" : "webp" };
}
function incrementRateLimit(key, limit, windowMs) {
  const now = Date.now();
  const current = attemptBuckets.get(key);
  if (!current || current.expiresAt <= now) {
    attemptBuckets.set(key, { count: 1, expiresAt: now + windowMs });
    return;
  }
  if (current.count >= limit) {
    throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Foram feitas demasiadas tentativas. Aguarde alguns minutos e tente novamente." });
  }
  current.count += 1;
}
function ipKey(ip) {
  return createHash("sha256").update(ip?.slice(0, 128) || "unknown", "utf8").digest("hex");
}
async function verifyTurnstile(token, ip, action) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) failUnavailable();
  try {
    const form = new URLSearchParams({ secret, response: token });
    if (ip) form.set("remoteip", ip);
    const response = await fetch(TURNSTILE_VERIFY_URL, { method: "POST", body: form });
    if (!response.ok) throw new Error("Turnstile verification unavailable");
    const result = await response.json();
    if (result.success !== true || result.action !== action) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "A verifica\xE7\xE3o anti-rob\xF4 falhou. Volte a verific\xE1-la e tente novamente." });
    }
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({ code: "BAD_REQUEST", message: "N\xE3o foi poss\xEDvel confirmar a verifica\xE7\xE3o anti-rob\xF4. Tente novamente." });
  }
}
function supabaseHeaders(config, extra = {}) {
  return {
    apikey: config.key,
    Authorization: `Bearer ${config.key}`,
    ...extra
  };
}
function encodedStoragePath(path4) {
  return path4.split("/").map(encodeURIComponent).join("/");
}
async function uploadPrivatePhoto(config, photo, objectPath) {
  const body = new ArrayBuffer(photo.bytes.byteLength);
  new Uint8Array(body).set(photo.bytes);
  const response = await fetch(`${config.url}/storage/v1/object/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}`, {
    method: "POST",
    headers: supabaseHeaders(config, { "Content-Type": photo.mimeType, "x-upsert": "false", "Cache-Control": "no-store" }),
    body
  });
  if (!response.ok) throw new Error(`Supabase Storage upload failed (${response.status})`);
}
async function createSignedCurriculumUploadUrl(config, objectPath) {
  const response = await fetch(`${config.url}/storage/v1/object/upload/sign/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}`, {
    method: "POST",
    headers: supabaseHeaders(config, { "Content-Type": "application/json" }),
    body: JSON.stringify({ upsert: true })
  });
  if (!response.ok) throw new Error(`Supabase signed upload creation failed (${response.status})`);
  const signed = await response.json();
  const token = signed.token || (signed.url ? new URL(signed.url, `${config.url}/storage/v1/`).searchParams.get("token") || void 0 : void 0);
  if (!token) throw new Error("Supabase did not return a signed upload token");
  const query = new URLSearchParams({ token });
  return `${config.url}/storage/v1/object/upload/sign/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}?${query.toString()}`;
}
async function createSignedReadUrl(config, objectPath) {
  const response = await fetch(`${config.url}/storage/v1/object/sign/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}`, {
    method: "POST",
    headers: supabaseHeaders(config, { "Content-Type": "application/json" }),
    body: JSON.stringify({ expiresIn: 600 })
  });
  if (!response.ok) throw new Error(`Supabase signed URL failed (${response.status})`);
  const signed = await response.json();
  if (!signed.signedURL) throw new Error("Supabase did not return a signed URL");
  return signed.signedURL.startsWith("/") ? `${config.url}/storage/v1${signed.signedURL}` : new URL(signed.signedURL, `${config.url}/storage/v1/`).toString();
}
async function deletePrivatePhoto(config, objectPath) {
  try {
    await fetch(`${config.url}/storage/v1/object/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}`, {
      method: "DELETE",
      headers: supabaseHeaders(config)
    });
  } catch {
  }
}
async function sendResendEmail(input) {
  const attachments = input.photo && input.photoFileName ? [{ filename: input.photoFileName, content: input.photo.bytes.toString("base64"), content_type: input.photo.mimeType }] : void 0;
  try {
    const response = await fetch(RESEND_EMAILS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${input.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: input.from || process.env.RESEND_FROM_EMAIL || "LB G\xEAnios Candidaturas <recrutamento@lbgenios.online>",
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: input.html,
        ...attachments ? { attachments } : {}
      })
    });
    if (!response.ok) console.error(`[Candidaturas] Resend rejected an email (HTTP ${response.status}).`);
    return response.ok;
  } catch {
    console.error("[Candidaturas] Resend request failed.");
    return false;
  }
}
async function getEmailVerification(config, id) {
  const url = new URL(`${config.url}/rest/v1/candidatura_email_verifications`);
  url.searchParams.set("select", "id,email,code_hash,expires_at,attempts,verified_at,consumed_at,curriculo_path,created_at");
  url.searchParams.set("id", `eq.${id}`);
  url.searchParams.set("limit", "1");
  const response = await fetch(url, { headers: supabaseHeaders(config) });
  if (!response.ok) throw new Error(`Supabase email verification lookup failed (${response.status})`);
  const rows = await response.json();
  return rows[0] ?? null;
}
async function patchEmailVerification(config, id, filters, patch) {
  const url = new URL(`${config.url}/rest/v1/candidatura_email_verifications`);
  url.searchParams.set("id", `eq.${id}`);
  for (const [key, value] of Object.entries(filters)) url.searchParams.set(key, value);
  const response = await fetch(url, {
    method: "PATCH",
    headers: supabaseHeaders(config, { "Content-Type": "application/json", Prefer: "return=representation" }),
    body: JSON.stringify(patch)
  });
  if (!response.ok) throw new Error(`Supabase email verification update failed (${response.status})`);
  return await response.json();
}
async function recentEmailCodeCount(config, email, after) {
  const url = new URL(`${config.url}/rest/v1/candidature_email_verifications`);
  url.searchParams.set("select", "id");
  url.searchParams.set("email", `eq.${email}`);
  url.searchParams.set("created_at", `gte.${after}`);
  url.searchParams.set("limit", "4");
  const response = await fetch(url, { headers: supabaseHeaders(config) });
  if (!response.ok) throw new Error(`Supabase email verification rate check failed (${response.status})`);
  const rows = await response.json();
  return rows.length;
}
async function requestCandidatureEmailCode(input, clientIp) {
  const publicConfig = getPublicCandidatureConfig();
  if (!publicConfig.submitAvailable) failUnavailable();
  const supabase = getSupabaseConfig();
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) failUnavailable();
  const email = input.email.trim().toLowerCase();
  incrementRateLimit(`email-code:${ipKey(clientIp)}:${createHash("sha256").update(email).digest("hex")}`, 3, EMAIL_CODE_TTL_MS);
  await verifyTurnstile(input.captchaToken, clientIp, "candidature_submit");
  const now = /* @__PURE__ */ new Date();
  const recent = await recentEmailCodeCount(supabase, email, new Date(now.getTime() - EMAIL_CODE_TTL_MS).toISOString());
  if (recent >= 3) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "J\xE1 foram enviados v\xE1rios c\xF3digos para este email. Aguarde alguns minutos e tente novamente." });
  const invalidateUrl = new URL(`${supabase.url}/rest/v1/candidatura_email_verifications`);
  invalidateUrl.searchParams.set("email", `eq.${email}`);
  invalidateUrl.searchParams.set("consumed_at", "is.null");
  invalidateUrl.searchParams.set("expires_at", `gt.${now.toISOString()}`);
  const invalidated = await fetch(invalidateUrl, {
    method: "PATCH",
    headers: supabaseHeaders(supabase, { "Content-Type": "application/json" }),
    body: JSON.stringify({ consumed_at: now.toISOString() })
  });
  if (!invalidated.ok) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "N\xE3o foi poss\xEDvel iniciar a verifica\xE7\xE3o por email. Tente novamente." });
  const challengeId = randomUUID();
  const code = randomInt(0, 1e6).toString().padStart(6, "0");
  const expiresAt = new Date(now.getTime() + EMAIL_CODE_TTL_MS).toISOString();
  const insert = await fetch(`${supabase.url}/rest/v1/candidatura_email_verifications`, {
    method: "POST",
    headers: supabaseHeaders(supabase, { "Content-Type": "application/json", Prefer: "return=minimal" }),
    body: JSON.stringify({ id: challengeId, email, code_hash: hashEmailVerificationCode(challengeId, email, code), expires_at: expiresAt })
  });
  if (!insert.ok) {
    console.error(`[Candidaturas] Could not store an email verification challenge (HTTP ${insert.status}).`);
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "N\xE3o foi poss\xEDvel iniciar a verifica\xE7\xE3o por email. Tente novamente." });
  }
  const sent = await sendResendEmail({
    apiKey: resendKey,
    to: email,
    from: "LB G\xE9nios Constru\xE7\xF5es <contacto@lbgenios.online>",
    subject: "O teu c\xF3digo de verifica\xE7\xE3o - LB G\xE9nios Constru\xE7\xF5es",
    text: `O teu c\xF3digo de verifica\xE7\xE3o da candidatura \xE9 ${code}.

O c\xF3digo expira em 5 minutos. Se n\xE3o pediste uma candidatura, ignora esta mensagem.

LB G\xE9nios Constru\xE7\xF5es`,
    html: `<p>O teu c\xF3digo de verifica\xE7\xE3o da candidatura \xE9:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>O c\xF3digo expira em 5 minutos. Se n\xE3o pediste uma candidatura, ignora esta mensagem.</p><p>LB G\xE9nios Constru\xE7\xF5es</p>`
  });
  if (!sent) {
    const deleteUrl = new URL(`${supabase.url}/rest/v1/candidatura_email_verifications`);
    deleteUrl.searchParams.set("id", `eq.${challengeId}`);
    await fetch(deleteUrl, { method: "DELETE", headers: supabaseHeaders(supabase) });
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "N\xE3o foi poss\xEDvel enviar o c\xF3digo para o seu email. Verifique o endere\xE7o e tente novamente." });
  }
  return { challengeId };
}
async function prepareCandidatureUpload(input, clientIp) {
  const supabase = getSupabaseConfig();
  await verifyTurnstile(input.captchaToken, clientIp, "candidature_submit");
  const record = await getEmailVerification(supabase, input.challengeId);
  if (!record || record.consumed_at) throw new TRPCError({ code: "BAD_REQUEST", message: "Este c\xF3digo j\xE1 n\xE3o est\xE1 activo. Pe\xE7a um novo c\xF3digo de verifica\xE7\xE3o." });
  if (record.attempts >= 5) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Foram feitas demasiadas tentativas. Pe\xE7a um novo c\xF3digo de verifica\xE7\xE3o." });
  const now = Date.now();
  const issueExpired = now > new Date(record.expires_at).getTime();
  const verifiedExpired = record.verified_at && now - new Date(record.verified_at).getTime() > VERIFIED_UPLOAD_TTL_MS;
  if (issueExpired || verifiedExpired) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "O c\xF3digo expirou. Pe\xE7a um novo c\xF3digo de verifica\xE7\xE3o." });
  }
  if (!emailVerificationCodeMatches(input.code, record)) {
    try {
      const updated = await patchEmailVerification(supabase, record.id, { attempts: `eq.${record.attempts}`, consumed_at: "is.null" }, { attempts: record.attempts + 1 });
      if (!updated.length) throw new Error("Verification attempt was not recorded");
    } catch {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "N\xE3o foi poss\xEDvel validar o c\xF3digo neste momento. Tente novamente." });
    }
    throw new TRPCError({ code: "BAD_REQUEST", message: "C\xF3digo incorreto. Tenta novamente." });
  }
  const path4 = record.curriculo_path || `curriculos/${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}/${record.id}-${randomUUID()}.pdf`;
  if (!record.verified_at || !record.curriculo_path) {
    const updated = await patchEmailVerification(supabase, record.id, { consumed_at: "is.null", attempts: `eq.${record.attempts}` }, {
      verified_at: record.verified_at || (/* @__PURE__ */ new Date()).toISOString(),
      curriculo_path: path4
    });
    if (!updated.length) throw new TRPCError({ code: "BAD_REQUEST", message: "A verifica\xE7\xE3o expirou. Pe\xE7a um novo c\xF3digo e tente novamente." });
  }
  try {
    return { uploadUrl: await createSignedCurriculumUploadUrl(supabase, path4), path: path4 };
  } catch (error) {
    console.error("[Candidaturas] Could not create a signed CV upload URL.", error instanceof Error ? error.message : "Unknown error");
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "N\xE3o foi poss\xEDvel preparar o envio do curr\xEDculo PDF. Tente novamente." });
  }
}
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}
async function validateStoredCurriculum(config, objectPath) {
  const response = await fetch(`${config.url}/storage/v1/object/${PHOTO_BUCKET}/${encodedStoragePath(objectPath)}`, {
    headers: supabaseHeaders(config)
  });
  if (!response.ok) throw new TRPCError({ code: "BAD_REQUEST", message: "O curr\xEDculo PDF n\xE3o foi carregado. Tente novamente." });
  const bytes = Buffer.from(await response.arrayBuffer());
  validateCurriculumPdfBytes(bytes);
}
function validateCurriculumPdfBytes(bytes) {
  if (bytes.length > CURRICULUM_MAX_BYTES) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "O curr\xEDculo PDF n\xE3o pode exceder 5 MB." });
  }
  if (bytes.length < 5 || bytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new TRPCError({ code: "BAD_REQUEST", message: "S\xF3 \xE9 permitido ficheiro PDF." });
  }
}
async function submitCandidature(input, clientIp) {
  const publicConfig = getPublicCandidatureConfig();
  if (!publicConfig.submitAvailable) failUnavailable();
  const supabase = getSupabaseConfig();
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) failUnavailable();
  incrementRateLimit(`submit:${ipKey(clientIp)}`, SUBMISSION_LIMIT, SUBMISSION_WINDOW_MS);
  const verification = await getEmailVerification(supabase, input.challengeId);
  if (!verification || verification.consumed_at || !verification.verified_at || !verification.curriculo_path) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Confirme o c\xF3digo de seis d\xEDgitos antes de enviar a candidatura." });
  }
  if (verification.email !== input.email.trim().toLowerCase() || verification.curriculo_path !== input.curriculoPath) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Os dados n\xE3o correspondem \xE0 verifica\xE7\xE3o de email. Recomece a verifica\xE7\xE3o." });
  }
  if (Date.now() > new Date(verification.expires_at).getTime() || Date.now() - new Date(verification.verified_at).getTime() > VERIFIED_UPLOAD_TTL_MS) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "A verifica\xE7\xE3o expirou. Pe\xE7a um novo c\xF3digo e tente novamente." });
  }
  if (!emailVerificationCodeMatches(input.code, verification)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "C\xF3digo incorreto. Tenta novamente." });
  }
  const photo = parsePhotoDataUrl(input.fotoDataUrl);
  await validateStoredCurriculum(supabase, verification.curriculo_path);
  const consumed = await patchEmailVerification(supabase, verification.id, {
    consumed_at: "is.null",
    verified_at: "not.is.null",
    curriculo_path: `eq.${verification.curriculo_path}`
  }, { consumed_at: (/* @__PURE__ */ new Date()).toISOString() });
  if (!consumed.length) throw new TRPCError({ code: "CONFLICT", message: "Esta candidatura j\xE1 foi enviada. N\xE3o \xE9 necess\xE1rio submet\xEA-la novamente." });
  const email = verification.email;
  const nome = input.nome.trim().replace(/\s+/g, " ");
  const telefone = input.telefone.trim();
  const area = input.area.trim().replace(/\s+/g, " ");
  const mensagem = input.mensagem?.trim() || "";
  const photoPath = `${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}/${randomUUID()}.${photo.extension}`;
  let record = null;
  let trackingCode = "";
  try {
    await uploadPrivatePhoto(supabase, photo, photoPath);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      trackingCode = generateTrackingCode();
      const row = {
        foto_url: photoPath,
        curriculo_url: verification.curriculo_path,
        nome,
        email,
        telefone,
        area,
        mensagem,
        codigo: hashTrackingCode(trackingCode),
        status: "pendente"
      };
      const response = await fetch(`${supabase.url}/rest/v1/candidaturas`, {
        method: "POST",
        headers: supabaseHeaders(supabase, { "Content-Type": "application/json", Prefer: "return=representation" }),
        body: JSON.stringify(row)
      });
      if (response.status === 409 && attempt < 3) continue;
      if (!response.ok) throw new Error(`Supabase database insert failed (${response.status})`);
      const records = await response.json();
      record = records[0] ?? null;
      if (!record) throw new Error("Supabase returned no inserted candidature");
      break;
    }
    if (!record) throw new Error("Could not allocate a unique tracking code");
  } catch (error) {
    await deletePrivatePhoto(supabase, photoPath);
    try {
      await patchEmailVerification(supabase, verification.id, { consumed_at: "not.is.null" }, { consumed_at: null });
    } catch {
    }
    console.error("[Candidaturas] Supabase submission failed.", error instanceof Error ? error.message : "Unknown error");
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "N\xE3o foi poss\xEDvel guardar a candidatura. Verifique os dados e tente novamente." });
  }
  const date = new Date(record.created_at || Date.now()).toLocaleString("pt-PT", { timeZone: "Africa/Luanda" });
  const trackingUrl = "https://lbgenios.online/acompanhar";
  const safeName = escapeHtml(nome);
  const safeArea = escapeHtml(area);
  const safeMessage = escapeHtml(mensagem || "\u2014").replace(/\n/g, "<br>");
  const candidateEmail = await sendResendEmail({
    apiKey: resendKey,
    to: email,
    subject: "Candidatura recebida \u2014 LB G\xEAnios",
    text: `Ol\xE1 ${nome},

Recebemos a sua candidatura para ${area}.

C\xF3digo de acompanhamento: ${trackingCode}
Acompanhe o estado e consulte os seus documentos em: ${trackingUrl}

Guarde este c\xF3digo. Para consultar a candidatura, ter\xE1 de indicar o mesmo email e c\xF3digo.

LB G\xEAnios`,
    html: `<p>Ol\xE1 ${safeName},</p><p>Recebemos a sua candidatura para <strong>${safeArea}</strong>.</p><p><strong>C\xF3digo de acompanhamento:</strong> ${trackingCode}</p><p><a href="${trackingUrl}">Acompanhar candidatura e consultar documentos</a></p><p>Guarde este c\xF3digo. Para consultar a candidatura, ter\xE1 de indicar o mesmo email e c\xF3digo.</p><p>LB G\xEAnios</p>`
  });
  const adminEmailSent = await sendResendEmail({
    apiKey: resendKey,
    to: "contacto@lbgenios.online",
    subject: `Nova candidatura \u2014 ${nome}`,
    text: `Nova candidatura recebida em ${date}.

Nome: ${nome}
Email: ${email}
Telefone: ${telefone}
\xC1rea/Fun\xE7\xE3o: ${area}
Mensagem: ${mensagem || "\u2014"}

A fotografia est\xE1 anexada. O curr\xEDculo PDF est\xE1 dispon\xEDvel atrav\xE9s do acompanhamento protegido: ${trackingUrl}
Email: ${email}
C\xF3digo de acompanhamento: ${trackingCode}`,
    html: `<p>Nova candidatura recebida em ${escapeHtml(date)}.</p><dl><dt><strong>Nome</strong></dt><dd>${safeName}</dd><dt><strong>Email</strong></dt><dd>${escapeHtml(email)}</dd><dt><strong>Telefone</strong></dt><dd>${escapeHtml(telefone)}</dd><dt><strong>\xC1rea/Fun\xE7\xE3o</strong></dt><dd>${safeArea}</dd></dl><p><strong>Mensagem</strong><br>${safeMessage}</p><p>A fotografia est\xE1 anexada. O curr\xEDculo PDF est\xE1 dispon\xEDvel pelo acompanhamento protegido.</p><p><a href="${trackingUrl}">Aceder \xE0 candidatura</a><br>Email: ${escapeHtml(email)}<br>C\xF3digo de acompanhamento: ${trackingCode}</p>`,
    photo,
    photoFileName: `candidatura-${randomUUID()}.${photo.extension}`
  });
  return { code: trackingCode, candidateEmailSent: candidateEmail, adminEmailSent, createdAt: record.created_at || (/* @__PURE__ */ new Date()).toISOString() };
}
async function lookupCandidature(input, clientIp) {
  const publicConfig = getPublicCandidatureConfig();
  if (!publicConfig.lookupAvailable) failUnavailable();
  const supabase = getSupabaseConfig();
  incrementRateLimit(`lookup:${ipKey(clientIp)}`, LOOKUP_LIMIT, LOOKUP_WINDOW_MS);
  await verifyTurnstile(input.captchaToken, clientIp, "candidature_lookup");
  const email = input.email.trim().toLowerCase();
  const url = new URL(`${supabase.url}/rest/v1/candidaturas`);
  url.searchParams.set("select", "id,foto_url,curriculo_url,nome,email,telefone,area,mensagem,codigo,status,created_at,mensagem_admin");
  url.searchParams.set("email", `eq.${email}`);
  url.searchParams.set("limit", "50");
  try {
    const response = await fetch(url, { headers: supabaseHeaders(supabase) });
    if (!response.ok) throw new Error(`Supabase lookup failed (${response.status})`);
    const records = await response.json();
    let match = null;
    for (const record of records) {
      const matches = codeMatchesHash(input.code, record.codigo);
      if (matches) match = record;
    }
    if (!match) throw new TRPCError({ code: "NOT_FOUND", message: "N\xE3o foi poss\xEDvel localizar uma candidatura com estes dados." });
    const fotoUrl = await createSignedReadUrl(supabase, match.foto_url);
    const curriculoUrl = match.curriculo_url ? await createSignedReadUrl(supabase, match.curriculo_url) : null;
    return {
      fotoUrl,
      curriculoUrl,
      nome: match.nome,
      email: match.email,
      telefone: match.telefone,
      area: match.area,
      mensagem: match.mensagem,
      status: match.status,
      dataEnvio: match.created_at,
      mensagemAdmin: match.mensagem_admin
    };
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    console.error("[Candidaturas] Supabase lookup failed.", error instanceof Error ? error.message : "Unknown error");
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "N\xE3o foi poss\xEDvel consultar a candidatura. Tente novamente mais tarde." });
  }
}

// server/_core/llm.ts
var ensureArray = (value) => Array.isArray(value) ? value : [value];
var normalizeContentPart = (part) => {
  if (typeof part === "string") {
    return { type: "text", text: part };
  }
  if (part.type === "text") {
    return part;
  }
  if (part.type === "image_url") {
    return part;
  }
  if (part.type === "file_url") {
    return part;
  }
  throw new Error("Unsupported message content part");
};
var normalizeMessage = (message) => {
  const { role, name, tool_call_id } = message;
  if (role === "tool" || role === "function") {
    const content = ensureArray(message.content).map((part) => typeof part === "string" ? part : JSON.stringify(part)).join("\n");
    return {
      role,
      name,
      tool_call_id,
      content
    };
  }
  const contentParts = ensureArray(message.content).map(normalizeContentPart);
  if (contentParts.length === 1 && contentParts[0].type === "text") {
    return {
      role,
      name,
      content: contentParts[0].text
    };
  }
  return {
    role,
    name,
    content: contentParts
  };
};
var normalizeToolChoice = (toolChoice, tools) => {
  if (!toolChoice) return void 0;
  if (toolChoice === "none" || toolChoice === "auto") {
    return toolChoice;
  }
  if (toolChoice === "required") {
    if (!tools || tools.length === 0) {
      throw new Error(
        "tool_choice 'required' was provided but no tools were configured"
      );
    }
    if (tools.length > 1) {
      throw new Error(
        "tool_choice 'required' needs a single tool or specify the tool name explicitly"
      );
    }
    return {
      type: "function",
      function: { name: tools[0].function.name }
    };
  }
  if ("name" in toolChoice) {
    return {
      type: "function",
      function: { name: toolChoice.name }
    };
  }
  return toolChoice;
};
var resolveApiUrl = () => ENV.forgeApiUrl && ENV.forgeApiUrl.trim().length > 0 ? `${ENV.forgeApiUrl.replace(/\/$/, "")}/v1/chat/completions` : "https://forge.manus.im/v1/chat/completions";
var assertApiKey = () => {
  if (!ENV.forgeApiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }
};
var normalizeResponseFormat = ({
  responseFormat,
  response_format,
  outputSchema,
  output_schema
}) => {
  const explicitFormat = responseFormat || response_format;
  if (explicitFormat) {
    if (explicitFormat.type === "json_schema" && !explicitFormat.json_schema?.schema) {
      throw new Error(
        "responseFormat json_schema requires a defined schema object"
      );
    }
    return explicitFormat;
  }
  const schema = outputSchema || output_schema;
  if (!schema) return void 0;
  if (!schema.name || !schema.schema) {
    throw new Error("outputSchema requires both name and schema");
  }
  return {
    type: "json_schema",
    json_schema: {
      name: schema.name,
      schema: schema.schema,
      ...typeof schema.strict === "boolean" ? { strict: schema.strict } : {}
    }
  };
};
var RETRY_MAX_RETRIES = 4;
var RETRY_BASE_DELAY_MS = 500;
var RETRY_MAX_DELAY_MS = 3e4;
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
var parseRetryAfter = (value) => {
  if (!value) return void 0;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1e3);
  const at = Date.parse(value);
  return Number.isNaN(at) ? void 0 : Math.max(0, at - Date.now());
};
var computeBackoffDelay = (attempt, retryAfterMs) => {
  const cap = Math.min(RETRY_BASE_DELAY_MS * 2 ** attempt, RETRY_MAX_DELAY_MS);
  const jittered = cap / 2 + Math.random() * (cap / 2);
  return Math.min(Math.max(jittered, retryAfterMs ?? 0), RETRY_MAX_DELAY_MS);
};
var fetchWithBackoff = async (url, init) => {
  let lastError;
  for (let attempt = 0; attempt <= RETRY_MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url, init);
      if (response.ok || attempt === RETRY_MAX_RETRIES) {
        return response;
      }
      const retryAfterMs = parseRetryAfter(
        response.headers.get("retry-after")
      );
      try {
        await response.body?.cancel();
      } catch {
      }
      console.warn(
        `LLM request retry ${attempt + 1}/${RETRY_MAX_RETRIES} after status ${response.status}`
      );
      await sleep(computeBackoffDelay(attempt, retryAfterMs));
    } catch (error) {
      lastError = error;
      if (attempt === RETRY_MAX_RETRIES) throw error;
      console.warn(
        `LLM request retry ${attempt + 1}/${RETRY_MAX_RETRIES} after network error`
      );
      await sleep(computeBackoffDelay(attempt));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("LLM request failed after exhausting retries");
};
async function invokeLLM(params) {
  assertApiKey();
  const {
    messages,
    tools,
    toolChoice,
    tool_choice,
    outputSchema,
    output_schema,
    responseFormat,
    response_format,
    model,
    thinking,
    reasoning,
    maxTokens,
    max_tokens
  } = params;
  const payload = {
    messages: messages.map(normalizeMessage)
  };
  if (model) {
    payload.model = model;
  }
  if (tools && tools.length > 0) {
    payload.tools = tools;
  }
  const normalizedToolChoice = normalizeToolChoice(
    toolChoice || tool_choice,
    tools
  );
  if (normalizedToolChoice) {
    payload.tool_choice = normalizedToolChoice;
  }
  const resolvedMaxTokens = max_tokens ?? maxTokens;
  if (typeof resolvedMaxTokens === "number") {
    payload.max_tokens = resolvedMaxTokens;
  }
  if (thinking) {
    payload.thinking = thinking;
  }
  if (reasoning) {
    payload.reasoning = reasoning;
  }
  const normalizedResponseFormat = normalizeResponseFormat({
    responseFormat,
    response_format,
    outputSchema,
    output_schema
  });
  if (normalizedResponseFormat) {
    payload.response_format = normalizedResponseFormat;
  }
  const response = await fetchWithBackoff(resolveApiUrl(), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${ENV.forgeApiKey}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `LLM invoke failed: ${response.status} ${response.statusText} \u2013 ${errorText}`
    );
  }
  return await response.json();
}

// server/_core/systemRouter.ts
import { z } from "zod";

// server/_core/notification.ts
import { TRPCError as TRPCError2 } from "@trpc/server";
var TITLE_MAX_LENGTH = 1200;
var CONTENT_MAX_LENGTH = 2e4;
var trimValue = (value) => value.trim();
var isNonEmptyString2 = (value) => typeof value === "string" && value.trim().length > 0;
var buildEndpointUrl = (baseUrl) => {
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return new URL(
    "webdevtoken.v1.WebDevService/SendNotification",
    normalizedBase
  ).toString();
};
var validatePayload = (input) => {
  if (!isNonEmptyString2(input.title)) {
    throw new TRPCError2({
      code: "BAD_REQUEST",
      message: "Notification title is required."
    });
  }
  if (!isNonEmptyString2(input.content)) {
    throw new TRPCError2({
      code: "BAD_REQUEST",
      message: "Notification content is required."
    });
  }
  const title = trimValue(input.title);
  const content = trimValue(input.content);
  if (title.length > TITLE_MAX_LENGTH) {
    throw new TRPCError2({
      code: "BAD_REQUEST",
      message: `Notification title must be at most ${TITLE_MAX_LENGTH} characters.`
    });
  }
  if (content.length > CONTENT_MAX_LENGTH) {
    throw new TRPCError2({
      code: "BAD_REQUEST",
      message: `Notification content must be at most ${CONTENT_MAX_LENGTH} characters.`
    });
  }
  return { title, content };
};
async function notifyOwner(payload) {
  const { title, content } = validatePayload(payload);
  if (!ENV.forgeApiUrl) {
    throw new TRPCError2({
      code: "INTERNAL_SERVER_ERROR",
      message: "Notification service URL is not configured."
    });
  }
  if (!ENV.forgeApiKey) {
    throw new TRPCError2({
      code: "INTERNAL_SERVER_ERROR",
      message: "Notification service API key is not configured."
    });
  }
  const endpoint = buildEndpointUrl(ENV.forgeApiUrl);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${ENV.forgeApiKey}`,
        "content-type": "application/json",
        "connect-protocol-version": "1"
      },
      body: JSON.stringify({ title, content })
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.warn(
        `[Notification] Failed to notify owner (${response.status} ${response.statusText})${detail ? `: ${detail}` : ""}`
      );
      return false;
    }
    return true;
  } catch (error) {
    console.warn("[Notification] Error calling notification service:", error);
    return false;
  }
}

// server/_core/trpc.ts
import { initTRPC, TRPCError as TRPCError3 } from "@trpc/server";
import superjson from "superjson";
var t = initTRPC.context().create({
  transformer: superjson
});
var router = t.router;
var publicProcedure = t.procedure;
var requireUser = t.middleware(async (opts) => {
  const { ctx, next } = opts;
  if (!ctx.user) {
    throw new TRPCError3({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user
    }
  });
});
var protectedProcedure = t.procedure.use(requireUser);
var adminProcedure = t.procedure.use(
  t.middleware(async (opts) => {
    const { ctx, next } = opts;
    if (!ctx.user || ctx.user.role !== "admin") {
      throw new TRPCError3({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }
    return next({
      ctx: {
        ...ctx,
        user: ctx.user
      }
    });
  })
);

// server/_core/systemRouter.ts
var systemRouter = router({
  health: publicProcedure.input(
    z.object({
      timestamp: z.number().min(0, "timestamp cannot be negative")
    })
  ).query(() => ({
    ok: true
  })),
  notifyOwner: adminProcedure.input(
    z.object({
      title: z.string().min(1, "title is required"),
      content: z.string().min(1, "content is required")
    })
  ).mutation(async ({ input }) => {
    const delivered = await notifyOwner(input);
    return {
      success: delivered
    };
  })
});

// shared/news.ts
var COMMISSION_CC_BY_URL = "https://creativecommons.org/licenses/by/4.0/";

// server/newsTranslation.ts
var TRANSLATION_ENDPOINT = "https://api.mymemory.translated.net/get";
var MAX_SEGMENT_BYTES = 470;
var CONTACT_EMAIL = "contacto@lbgenios.online";
var TRANSLATION_CACHE = /* @__PURE__ */ new Map();
function splitLongToken(token, maxBytes) {
  const chunks = [];
  let current = "";
  for (const character of Array.from(token)) {
    if (current && new TextEncoder().encode(current + character).length > maxBytes) {
      chunks.push(current);
      current = "";
    }
    current += character;
  }
  if (current) chunks.push(current);
  return chunks;
}
function splitTranslationSegments(text2, maxBytes = MAX_SEGMENT_BYTES) {
  const protectedDecimals = text2.replace(/(\d)\.(?=\d)/g, "$1\uE000");
  const sentences = (protectedDecimals.match(/[^.!?]+[.!?]*|[^.!?]+$/g) ?? [protectedDecimals]).map((sentence) => sentence.replace(/\uE000/g, "."));
  const segments = [];
  for (const sentence of sentences.map((part) => part.trim()).filter(Boolean)) {
    if (new TextEncoder().encode(sentence).length <= maxBytes) {
      segments.push(sentence);
      continue;
    }
    let current = "";
    for (const word of sentence.split(/\s+/)) {
      if (new TextEncoder().encode(word).length > maxBytes) {
        if (current) segments.push(current);
        segments.push(...splitLongToken(word, maxBytes));
        current = "";
        continue;
      }
      const candidate = current ? `${current} ${word}` : word;
      if (new TextEncoder().encode(candidate).length <= maxBytes) {
        current = candidate;
      } else {
        if (current) segments.push(current);
        current = word;
      }
    }
    if (current) segments.push(current);
  }
  return segments;
}
function containsEnglishMarkers(text2) {
  const markers = text2.match(/\b(?:the|and|according|compared|increased|decreased|construction output|real estate|building permits|rose|fell|has been|were|industry)\b/gi) ?? [];
  return markers.length >= 2 || /\b(?:according to|construction output|real estate market|building permits)\b/i.test(text2);
}
function isUsableTranslation(original, translated) {
  return Boolean(
    translated?.trim() && translated.trim().toLocaleLowerCase() !== original.trim().toLocaleLowerCase() && !containsEnglishMarkers(translated)
  );
}
function removePublisherMentions(text2) {
  return text2.replace(/\b(?:do|da)\s+Eurostat(?:,?\s+(?:o\s+)?(?:serviço|organismo|gabinete)(?:\s+de estatística)?\s+da\s+(?:União Europeia|UE))?/gi, "").replace(/\bEurostat\b/gi, "").replace(/\b(?:Comissão Europeia|European Commission|BBC|CNN|Euronews)\b/gi, "").replace(/\s+([,.;:])/g, "$1").replace(/\s+(?:do|da|de)\s*$/i, "").replace(/\s{2,}/g, " ").trim();
}
async function translateSegment(segment) {
  const cacheKey = `${segment}\0en|pt-PT`;
  const cached = TRANSLATION_CACHE.get(cacheKey);
  if (cached) return cached;
  const url = new URL(TRANSLATION_ENDPOINT);
  url.searchParams.set("q", segment);
  url.searchParams.set("langpair", "en|pt-PT");
  url.searchParams.set("de", CONTACT_EMAIL);
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "LBGeniosNews/1.0 (+https://lbgenios.online)" },
    signal: AbortSignal.timeout(8e3)
  });
  if (!response.ok) throw new Error(`Translation service HTTP ${response.status}`);
  const result = await response.json();
  const translated = result.responseData?.translatedText?.trim();
  if (result.responseStatus !== 200 || !translated || containsEnglishMarkers(translated)) return null;
  TRANSLATION_CACHE.set(cacheKey, translated);
  if (TRANSLATION_CACHE.size > 1e3) {
    const oldestKey = TRANSLATION_CACHE.keys().next().value;
    if (oldestKey) TRANSLATION_CACHE.delete(oldestKey);
  }
  return translated;
}
async function translateNewsText(text2) {
  const segments = splitTranslationSegments(text2);
  if (segments.length === 0) return "";
  const translatedSegments = [];
  for (const segment of segments) {
    const translated = await translateSegment(segment);
    if (!translated) return null;
    translatedSegments.push(translated);
  }
  return translatedSegments.join(" ").replace(/\s+/g, " ").trim();
}

// server/news.ts
var EUROSTAT_INDUSTRY_FEED = new URL("https://ec.europa.eu/eurostat/en/search");
EUROSTAT_INDUSTRY_FEED.search = new URLSearchParams({
  p_p_id: "estatsearchportlet_WAR_estatsearchportlet",
  p_p_lifecycle: "2",
  p_p_state: "maximized",
  p_p_mode: "view",
  p_p_resource_id: "atom",
  _estatsearchportlet_WAR_estatsearchportlet_theme: "PER_INDCOM",
  _estatsearchportlet_WAR_estatsearchportlet_collection: "CAT_PREREL"
}).toString();
var FEEDS = [
  { name: "Comiss\xE3o Europeia", url: "https://commission.europa.eu/news/feed_en" },
  { name: "Eurostat", url: EUROSTAT_INDUSTRY_FEED.toString() }
];
var CACHE_TTL_MS = 10 * 60 * 1e3;
var MAX_AGE_MS = 60 * 24 * 60 * 60 * 1e3;
var MAX_FEED_CHARS = 15e5;
var MAX_SUMMARY_CHARS = 360;
var FETCH_TIMEOUT_MS = 7e3;
var MAX_ITEMS = 20;
var DUPLICATE_TITLE_WINDOW_MS = 7 * 24 * 60 * 60 * 1e3;
var TOPIC_PATTERN = /\b(civil engineering|construction|construction industry|construction market|construction output|construction price|building permit|building permits|building construction|building industry|buildings?|real estate|property market|housing|house prices?|infrastructure|infrastructures|transport infrastructure|energy infrastructure|urban development|roads?|railways?|bridges?|airports?|ports?|engenharia civil|construcao civil|construcao|imobiliario|imobiliaria|imoveis|mercado imobiliario|habitacao|mercado habitacional|infraestrutura|infraestruturas|edificios?|obras|estradas?|ferrovias?|pontes?|aeroportos?|portos?)\b/;
var EXCLUDED_PATTERN = /\b(football|soccer|futebol|sport|sports|desporto|desportos|politics|political|politica|politico|politicos|election|elections|campaign|parliament|senate|congress|politician|gossip|celebrity|celebrities|fofoca|reality show|showbiz|entertainment|telenovela|scandal|fashion|movie star)\b/;
var STOP_WORDS = /* @__PURE__ */ new Set([
  "about",
  "after",
  "along",
  "also",
  "among",
  "and",
  "are",
  "around",
  "from",
  "into",
  "more",
  "over",
  "that",
  "the",
  "this",
  "with",
  "within",
  "without",
  "years",
  "year",
  "for",
  "with",
  "and",
  "the",
  "from",
  "both",
  "down",
  "up",
  "of",
  "in",
  "by",
  "to",
  "a",
  "an",
  "on",
  "as",
  "at",
  "is",
  "it",
  "its",
  "new",
  "eu",
  "european",
  "europe",
  "commission",
  "eurostat",
  "news"
]);
var cachedSnapshot = null;
var pendingFetch = null;
async function translateNewsItems(items) {
  const output = [];
  const sourceNamePattern = /\b(?:Eurostat|European Commission|Comissão Europeia|BBC|CNN|Euronews)\b/i;
  for (let offset = 0; offset < items.length; offset += 3) {
    const batch = items.slice(offset, offset + 3);
    const translations = await Promise.all(batch.map(async (item) => {
      try {
        const title = await translateNewsText(item.title);
        if (!isUsableTranslation(item.title, title) || sourceNamePattern.test(title)) return null;
        let summary = "";
        if (item.summary) {
          const translatedSummary = await translateNewsText(item.summary);
          if (isUsableTranslation(item.summary, translatedSummary)) {
            summary = removePublisherMentions(translatedSummary);
          }
        }
        return { ...item, title, summary };
      } catch (error) {
        console.warn(`[News] Falha na tradu\xE7\xE3o ${item.id}:`, error instanceof Error ? error.message : error);
        return null;
      }
    }));
    output.push(...translations.filter((item) => item !== null));
  }
  return output;
}
function decodeXml(value) {
  const namedEntities = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    rsquo: "\u2019",
    lsquo: "\u2018",
    rdquo: "\u201D",
    ldquo: "\u201C",
    ndash: "\u2013",
    mdash: "\u2014",
    hellip: "\u2026"
  };
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&#x([\da-f]{1,6});/gi, (_match, hex) => String.fromCodePoint(Number.parseInt(hex, 16))).replace(/&#(\d+);/g, (_match, decimal) => String.fromCodePoint(Number.parseInt(decimal, 10))).replace(/&([a-z][a-z\d]+);/gi, (match, entity) => namedEntities[entity.toLowerCase()] ?? match).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function getTagText(xml, tagName) {
  const escapedName = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = xml.match(new RegExp(`<${escapedName}\\b[^>]*>([\\s\\S]*?)<\\/${escapedName}\\s*>`, "i"));
  return match?.[1] ? decodeXml(match[1]) : "";
}
function getAttribute(tag, attributeName) {
  const escapedName = attributeName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return tag.match(new RegExp(`\\b${escapedName}\\s*=\\s*(["'])(.*?)\\1`, "i"))?.[2] ?? "";
}
function isAllowedPublisherHost(hostname) {
  return hostname === "europa.eu" || hostname.endsWith(".europa.eu");
}
function getEntryUrl(entry, baseUrl) {
  const linkTags = Array.from(entry.matchAll(/<link\b[^>]*?(?:\/>|>)/gi), (match) => match[0]);
  const alternateTag = linkTags.find((tag) => getAttribute(tag, "rel").toLowerCase() !== "self" && getAttribute(tag, "href"));
  const href = alternateTag ? getAttribute(alternateTag, "href") : "";
  const rawLink = href || getTagText(entry, "link");
  if (!rawLink) return "";
  try {
    const url = new URL(rawLink, baseUrl);
    if (url.protocol === "http:" && isAllowedPublisherHost(url.hostname)) url.protocol = "https:";
    if (url.protocol !== "https:" || !isAllowedPublisherHost(url.hostname)) return "";
    url.hash = "";
    for (const key of Array.from(url.searchParams.keys())) {
      if (/^(utm_|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
    }
    return url.toString();
  } catch {
    return "";
  }
}
function normalizeText(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function isRelevantNewsText(value) {
  const normalized = normalizeText(value);
  return TOPIC_PATTERN.test(normalized) && !EXCLUDED_PATTERN.test(normalized);
}
function makeId(title, url) {
  const slug = normalizeText(title).replace(/\s+/g, "-").slice(0, 72) || "noticia";
  let hash = 2166136261;
  for (let index = 0; index < url.length; index += 1) {
    hash ^= url.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `${slug}-${(hash >>> 0).toString(36)}`;
}
function parseEntry(entry, source) {
  const title = getTagText(entry, "title");
  const summary = getTagText(entry, "description") || getTagText(entry, "summary") || getTagText(entry, "content:encoded") || getTagText(entry, "content");
  const rawDate = getTagText(entry, "pubDate") || getTagText(entry, "published") || getTagText(entry, "updated") || getTagText(entry, "dc:date");
  const url = getEntryUrl(entry, source.url);
  const date = rawDate ? new Date(rawDate) : null;
  if (!title || !url || !date || Number.isNaN(date.getTime())) return null;
  return { title, summary, url, publishedAt: date.toISOString() };
}
function parseNewsFeed(xml, source) {
  if (!xml.trim() || xml.length > MAX_FEED_CHARS) return [];
  const entryBlocks = Array.from(xml.matchAll(/<(item|entry)\b[^>]*>[\s\S]*?<\/\1\s*>/gi), (match) => match[0]);
  const now = Date.now();
  return entryBlocks.flatMap((entry) => {
    const parsed = parseEntry(entry, source);
    if (!parsed) return [];
    const age = now - new Date(parsed.publishedAt).getTime();
    if (age < -24 * 60 * 60 * 1e3 || age > MAX_AGE_MS) return [];
    if (!isRelevantNewsText(`${parsed.title} ${parsed.summary}`)) return [];
    const summary = parsed.summary.length > MAX_SUMMARY_CHARS ? `${parsed.summary.slice(0, MAX_SUMMARY_CHARS).trimEnd()}\u2026` : parsed.summary;
    return [{
      id: makeId(parsed.title, parsed.url),
      title: parsed.title,
      summary,
      source: source.name,
      url: parsed.url,
      publishedAt: parsed.publishedAt,
      licenseName: "CC BY 4.0",
      licenseUrl: COMMISSION_CC_BY_URL
    }];
  });
}
function overlapRatio(left, right) {
  const leftWords = new Set(normalizeText(left).split(" ").filter((word) => word.length > 2 && !STOP_WORDS.has(word)));
  const rightWords = new Set(normalizeText(right).split(" ").filter((word) => word.length > 2 && !STOP_WORDS.has(word)));
  if (leftWords.size < 4 || rightWords.size < 4) return leftWords.size === rightWords.size && normalizeText(left) === normalizeText(right) ? 1 : 0;
  const intersection = Array.from(leftWords).filter((word) => rightWords.has(word)).length;
  return intersection / Math.min(leftWords.size, rightWords.size);
}
function deduplicateNews(items) {
  const seenUrls = /* @__PURE__ */ new Set();
  const unique = [];
  for (const item of [...items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))) {
    if (seenUrls.has(item.url)) continue;
    if (unique.some((existing) => {
      const publishedDifference = Math.abs(Date.parse(existing.publishedAt) - Date.parse(item.publishedAt));
      return publishedDifference <= DUPLICATE_TITLE_WINDOW_MS && overlapRatio(existing.title, item.title) >= 0.82;
    })) continue;
    seenUrls.add(item.url);
    unique.push(item);
    if (unique.length >= MAX_ITEMS) break;
  }
  return unique;
}
async function fetchSource(source) {
  try {
    const response = await fetch(source.url, {
      headers: {
        Accept: "application/atom+xml, application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.1",
        "User-Agent": "LBGeniosNews/1.0 (+https://lbgenios.online)"
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const xml = await response.text();
    return parseNewsFeed(xml, source);
  } catch (error) {
    console.warn(`[News] Falha ao consultar ${source.name}:`, error instanceof Error ? error.message : error);
    return [];
  }
}
async function loadNewsSnapshot() {
  const sourceResults = await Promise.all(FEEDS.map(fetchSource));
  const items = deduplicateNews(sourceResults.flat());
  return {
    items: await translateNewsItems(items),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
async function getNewsFeedSnapshot() {
  const now = Date.now();
  if (cachedSnapshot && cachedSnapshot.expiresAt > now) return cachedSnapshot.snapshot;
  if (pendingFetch) return pendingFetch;
  pendingFetch = loadNewsSnapshot().then((snapshot) => {
    if (snapshot.items.length === 0 && cachedSnapshot?.snapshot.items.length) return cachedSnapshot.snapshot;
    cachedSnapshot = { snapshot, expiresAt: Date.now() + CACHE_TTL_MS };
    return snapshot;
  }).finally(() => {
    pendingFetch = null;
  });
  return pendingFetch;
}

// server/routers.ts
var chatMessageSchema = z2.object({
  role: z2.enum(["assistant", "user"]),
  content: z2.string().max(3e3)
});
var leadSchema = z2.object({
  requestType: z2.enum(["quote", "visit"]),
  projectType: z2.string().max(500).optional(),
  category: z2.string().max(500).optional(),
  location: z2.string().max(500).optional(),
  size: z2.string().max(500).optional(),
  plans: z2.string().max(500).optional(),
  start: z2.string().max(500).optional(),
  budget: z2.string().max(500).optional(),
  name: z2.string().min(1).max(250),
  contact: z2.string().min(1).max(250),
  reason: z2.string().max(1e3).optional(),
  preferredDate: z2.string().max(500).optional(),
  summary: z2.string().max(6e3).optional()
});
var candidatureSchema = z2.object({
  challengeId: z2.string().uuid(),
  code: z2.string().regex(/^\d{6}$/),
  nome: z2.string().trim().min(2).max(150),
  email: z2.string().trim().email().max(254),
  telefone: z2.string().trim().min(6).max(40),
  area: z2.string().trim().min(2).max(160),
  mensagem: z2.string().trim().max(1e3).optional(),
  fotoDataUrl: z2.string().max(29e5),
  curriculoPath: z2.string().min(1).max(512)
});
var candidatureEmailCodeRequestSchema = z2.object({
  email: z2.string().trim().email().max(254),
  captchaToken: z2.string().min(1).max(4096)
});
var candidatureEmailCodeVerifySchema = z2.object({
  challengeId: z2.string().uuid(),
  code: z2.string().regex(/^\d{6}$/),
  captchaToken: z2.string().min(1).max(4096)
});
var candidatureLookupSchema = z2.object({
  email: z2.string().trim().email().max(254),
  code: z2.string().trim().toUpperCase().regex(/^LB-[A-F0-9]{20}$/),
  captchaToken: z2.string().min(1).max(4096)
});
function getClientIp(req) {
  return req.ip;
}
var appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true };
    })
  }),
  assistant: router({
    reply: publicProcedure.input(
      z2.object({
        mode: z2.enum(["quote", "visit"]),
        conversation: z2.array(chatMessageSchema).max(20),
        nextPrompt: z2.string().max(500)
      })
    ).mutation(async ({ input }) => {
      try {
        const response = await invokeLLM({
          model: "gpt-5-mini",
          messages: [
            {
              role: "system",
              content: "\xC9s o assistente comercial da LB G\xEAnios, empresa portuguesa de engenharia e constru\xE7\xE3o civil. Responde em portugu\xEAs de Portugal, com naturalidade, brevidade e profissionalismo. Est\xE1s a ajudar a recolher informa\xE7\xE3o inicial para um pedido de or\xE7amento ou visita t\xE9cnica. N\xE3o inventes pre\xE7os, prazos, disponibilidade ou condi\xE7\xF5es. N\xE3o repitas todas as perguntas; reconhece apenas a \xFAltima resposta com uma frase curta e apresenta exactamente a pr\xF3xima pergunta fornecida. N\xE3o uses emojis."
            },
            ...input.conversation,
            { role: "user", content: `A pr\xF3xima pergunta obrigat\xF3ria \xE9: ${input.nextPrompt}` }
          ]
        });
        const content = response.choices?.[0]?.message?.content;
        if (typeof content === "string" && content.trim()) return { message: content.trim() };
      } catch (error) {
        console.warn("[Assistant] LLM unavailable, using deterministic flow", error);
      }
      return { message: "Obrigado pela informa\xE7\xE3o." };
    })
  }),
  leads: router({
    create: publicProcedure.input(leadSchema).mutation(async ({ input }) => {
      const result = await createLeadSubmission(input);
      return { success: true, saved: result.saved };
    })
  }),
  candidaturas: router({
    publicConfig: publicProcedure.query(() => getPublicCandidatureConfig()),
    requestEmailCode: publicProcedure.input(candidatureEmailCodeRequestSchema).mutation(({ ctx, input }) => requestCandidatureEmailCode(input, getClientIp(ctx.req))),
    verifyEmailCode: publicProcedure.input(candidatureEmailCodeVerifySchema).mutation(({ ctx, input }) => prepareCandidatureUpload(input, getClientIp(ctx.req))),
    submit: publicProcedure.input(candidatureSchema).mutation(({ ctx, input }) => submitCandidature(input, getClientIp(ctx.req))),
    lookup: publicProcedure.input(candidatureLookupSchema).mutation(({ ctx, input }) => lookupCandidature(input, getClientIp(ctx.req)))
  }),
  news: router({
    feed: publicProcedure.query(async ({ ctx }) => {
      ctx.res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=900");
      return getNewsFeedSnapshot();
    })
  })
});

// server/_core/context.ts
async function createContext(opts) {
  let user = null;
  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    user = null;
  }
  return {
    req: opts.req,
    res: opts.res,
    user
  };
}

// server/_core/app.ts
var app = express2();
app.set("trust proxy", 1);
app.use(express2.json({ limit: "50mb" }));
app.use(express2.urlencoded({ limit: "50mb", extended: true }));
app.use(
  "/manus-storage",
  express2.static(path3.resolve(process.cwd(), "client/public/manus-storage"))
);
registerStorageProxy(app);
registerOAuthRoutes(app);
app.use(
  "/api/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext
  })
);

// server/_core/index.ts
function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}
async function findAvailablePort(startPort = 3e3) {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}
async function startServer() {
  const server = createServer(app);
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);
  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }
  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}
startServer().catch(console.error);
