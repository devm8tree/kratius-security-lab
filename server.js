const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 8090);
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = __dirname;
const WORKSPACE_DIR = path.join(ROOT, "lab-workspace");
const STATE_FILE = path.join(ROOT, "kratius-progress.json");
const USERS_FILE = path.join(ROOT, "kratius-users.json");
const HINT_COST = 20;

if (!fs.existsSync(WORKSPACE_DIR)) {
  fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
}

const SERVER_SECRET = process.env.KRATIUS_SECRET || crypto.randomBytes(24).toString("hex");
const INSTRUCTOR_PIN = process.env.KRATIUS_INSTRUCTOR_PIN || crypto.randomBytes(5).toString("hex");

function loadUsersStore() {
  try {
    if (fs.existsSync(USERS_FILE)) return JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
  } catch (_) {}
  return { users: {} }; // keyed by lowercase identifier (email or username)
}
let usersStore = loadUsersStore();
function saveUsersStore() {
  try { fs.writeFileSync(USERS_FILE, JSON.stringify(usersStore, null, 2), "utf8"); } catch (_) {}
}

function hashPasswordPbkdf2(password, saltHex) {
  return crypto.pbkdf2Sync(String(password), saltHex, 100000, 32, "sha256").toString("hex");
}

function createSignedSessionToken(loginId) {
  const b64 = Buffer.from(JSON.stringify({ uid: loginId, ts: Date.now() }), "utf8").toString("base64");
  const sig = crypto.createHmac("sha256", SERVER_SECRET).update(`sess.${b64}`).digest("hex");
  return `${b64}.${sig}`;
}

function getAuthenticatedUser(req) {
  const tok = String(req.headers["x-kratius-session"] || "");
  if (!tok.includes(".")) return null;
  const [b64, sig] = tok.split(".");
  const expected = crypto.createHmac("sha256", SERVER_SECRET).update(`sess.${b64}`).digest("hex");
  if (sig !== expected) return null;
  try {
    const { uid } = JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
    return usersStore.users[uid] || null;
  } catch (_) {
    return null;
  }
}

function signCheckpoint() {
  const payload = JSON.stringify({
    unlockedMax: db.unlockedMax,
    activeNum: db.activeNum,
    xp: db.xp,
    solved: db.solved,
    steps: db.steps,
    ts: Date.now()
  });
  const b64 = Buffer.from(payload, "utf8").toString("base64");
  const sig = crypto.createHmac("sha256", SERVER_SECRET).update(b64).digest("hex");
  return `${b64}.${sig}`;
}

function tryRestoreSignedCheckpoint(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return false;
  const [b64, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", SERVER_SECRET).update(b64).digest("hex");
  if (sig !== expected) return false; // Blocks any client tampering!
  try {
    const parsed = JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
    if ((parsed.unlockedMax || 1) > (db.unlockedMax || 1) || Object.keys(parsed.solved || {}).length > Object.keys(db.solved || {}).length) {
      db.unlockedMax = parsed.unlockedMax || 1;
      db.activeNum = parsed.activeNum || 1;
      db.xp = typeof parsed.xp === "number" ? parsed.xp : 0;
      db.solved = parsed.solved || {};
      db.steps = parsed.steps || {};
      saveServerState();
      return true;
    }
  } catch (_) {}
  return false;
}

function loadServerState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
    }
  } catch (_) {}
  return {
    unlockedMax: 1,
    activeNum: 1,
    xp: 0,
    solved: {},
    steps: {},
    wrongAttempts: {},
    customFlags: {},
    unlockAll: false,
    lastLaptopSignal: null
  };
}

let db = loadServerState();

function saveServerState() {
  try {
    saveUsersStore();
    fs.writeFileSync(STATE_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch (_) {}
}

function computeDynamicFlag(classNum) {
  if (db.customFlags[String(classNum)]) {
    return db.customFlags[String(classNum)];
  }
  const digest = crypto
    .createHmac("sha256", SERVER_SECRET)
    .update(`kratius-v5-class-${classNum}-max-${db.unlockedMax}`)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();
  return `KSL-${String(classNum).padStart(3, "0")}-${digest}`;
}

/* 6 Rotating Hands-On Verification Modes (Only 1 in 6 uses curl!)
   mode 0: Kali curl -I header check
   mode 1: Burp Repeater Raw Packet Editor (POST + application/json)
   mode 2: Kali CLI Decoder / Grep ('base64 -d' or 'grep')
   mode 3: Burp Repeater Custom Security Header Editor
   mode 4: Kali CLI File Hardening ('chmod 600')
   mode 5: Kali CLI Socket & Port Audit ('ss -tulnp')
*/
function getHandsOnSpec(classNum, baseUrl = "http://127.0.0.1:8090") {
  const mode = (classNum - 1) % 6;
  const code = String(classNum).padStart(3, "0");

  if (mode === 0) {
    return {
      mode: "KALI_CURL_HEAD",
      toolType: "terminal",
      hintText: `In the Kali terminal, type by hand: curl -I ${baseUrl}/api/challenge/${classNum}`,
      validateCli: (cmd) => /^curl\s+(-I|--head)\s+(https?:\/\/[^\s/]+)?\/api\/challenge\/(\d+)\s*$/i.test(cmd.trim()) && cmd.includes(String(classNum))
    };
  }
  if (mode === 1) {
    return {
      mode: "BURP_REPEATER_POST",
      toolType: "burp",
      hintText: `In Tab 2 (Burp Repeater), change line 1 from GET to POST, add 'Content-Type: application/json', include a JSON body like {"verify":true}, and click Send!`,
      validateBurp: (rawReq) => {
        const lines = rawReq.trim().split(/\r?\n/);
        const first = lines[0] || "";
        const hasPost = /^POST\s+\/api\/challenge\//i.test(first) && first.includes(String(classNum));
        const hasJsonHdr = /content-type:\s*application\/json/i.test(rawReq);
        const parts = rawReq.split(/\r?\n\r?\n/);
        const bodyStr = (parts[1] || "").trim();
        let validJson = false;
        try {
          validJson = Boolean(bodyStr && JSON.parse(bodyStr));
        } catch (_) {}
        return { ok: hasPost && hasJsonHdr && validJson, hasPost, hasJsonHdr, validJson };
      }
    };
  }
  if (mode === 2) {
    return {
      mode: "KALI_CLI_DECODE_GREP",
      toolType: "terminal",
      hintText: `In the Kali terminal, type by hand: grep "VERIFY_${code}" audit_${code}.log`,
      validateCli: (cmd) => {
        const c = cmd.trim();
        return /^grep\s+(-i\s+)?["']?VERIFY_/i.test(c) && c.includes(`VERIFY_${code}`) && c.includes(`audit_${code}.log`);
      }
    };
  }
  if (mode === 3) {
    return {
      mode: "BURP_REPEATER_HEADER",
      toolType: "burp",
      hintText: `In Tab 2 (Burp Repeater), add the header line 'X-Audit-Class: ${code}' right below Host and click Send!`,
      validateBurp: (rawReq) => {
        const re = new RegExp(`x-audit-class:\\s*${code}\\b`, "i");
        return { ok: re.test(rawReq) };
      }
    };
  }
  if (mode === 4) {
    return {
      mode: "KALI_CLI_CHMOD",
      toolType: "terminal",
      hintText: `In the Kali terminal, lock the key file permissions by typing: chmod 600 id_rsa_${code}.key`,
      validateCli: (cmd) => {
        const re = new RegExp(`^chmod\\s+0?600\\s+id_rsa_${code}\\.key$`);
        return re.test(cmd.trim());
      }
    };
  }
  return {
    mode: "KALI_CLI_SOCKETS",
    toolType: "terminal",
    hintText: `In the Kali terminal, inspect listening TCP/UDP sockets by typing: ss -tulnp`,
    validateCli: (cmd) => /^ss\s+-[tulnp]{3,6}$/.test(cmd.trim())
  };
}

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  if (status === 204) return res.end();
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => {
      if (body.length < 32768) body += chunk;
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch (_) {
        resolve({ _raw: body });
      }
    });
  });
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".mp3": "audio/mpeg"
};

const PUBLIC_FILES = new Set([
  "index.html",
  "styles.css",
  "curriculum.js",
  "app.js",
  "manifest.json",
  "sw.js",
  "icon.svg"
]);
function isAllowedStaticPath(relPath) {
  if (PUBLIC_FILES.has(relPath)) return true;
  if (/^audio\/[a-z0-9_-]+\.mp3$/i.test(relPath)) return true;
  return false;
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const pathname = parsedUrl.pathname;

  // Bind active `db` pointer to logged-in user's private progress (or guest progress if unauthenticated!)
  const authUser = getAuthenticatedUser(req);
  const guestDb = loadServerState();
  db = authUser ? authUser.progress : guestDb;
  const persistCurrentDb = () => {
    if (authUser) saveUsersStore();
    else {
      try { fs.writeFileSync(STATE_FILE, JSON.stringify(db, null, 2), "utf8"); } catch (_) {}
    }
  };

  // 0. Multi-User Account Sign Up & Login (PBKDF2-SHA256, 100k iterations)
  if (pathname === "/api/auth/signup" && req.method === "POST") {
    const body = await readJsonBody(req);
    const loginId = String(body.identifier || "").trim().toLowerCase();
    const displayName = String(body.displayName || loginId).trim().slice(0, 32);
    const password = String(body.password || "");
    if (loginId.length < 3) return sendJson(res, 400, { ok: false, error: "Username or email must be at least 3 characters." });
    if (password.length < 6) return sendJson(res, 400, { ok: false, error: "Password must be at least 6 characters." });
    if (usersStore.users[loginId]) return sendJson(res, 409, { ok: false, error: "An account with that email/username already exists—please Log In!" });

    const salt = crypto.randomBytes(16).toString("hex");
    const hash = hashPasswordPbkdf2(password, salt);
    // Carry over Guest Class #001 XP & solve seamlessly into their new account!
    const guestSolved1 = Boolean(guestDb.solved && guestDb.solved["1"]);
    usersStore.users[loginId] = {
      loginId,
      displayName,
      avatar: String(body.avatar || "🛡"),
      careerPath: String(body.careerPath || "Full-Stack Cyber"),
      salt,
      hash,
      createdAt: new Date().toISOString(),
      progress: {
        unlockedMax: guestSolved1 ? 2 : 1,
        activeNum: guestSolved1 ? 2 : 1,
        xp: guestSolved1 ? Math.max(guestDb.xp || 0, 100) : (guestDb.xp || 0),
        solved: guestSolved1 ? { "1": true } : {},
        steps: guestSolved1 ? { "1": 3 } : { ...guestDb.steps },
        wrongAttempts: {},
        customFlags: {},
        unlockAll: false,
        lastLaptopSignal: null
      }
    };
    saveUsersStore();
    const sessionToken = createSignedSessionToken(loginId);
    return sendJson(res, 200, {
      ok: true,
      sessionToken,
      user: { loginId, displayName, avatar: usersStore.users[loginId].avatar, careerPath: usersStore.users[loginId].careerPath }
    });
  }

  if (pathname === "/api/auth/login" && req.method === "POST") {
    const body = await readJsonBody(req);
    const loginId = String(body.identifier || "").trim().toLowerCase();
    const password = String(body.password || "");
    const record = usersStore.users[loginId];
    if (!record || hashPasswordPbkdf2(password, record.salt) !== record.hash) {
      return sendJson(res, 401, { ok: false, error: "Invalid email/username or password." });
    }
    const sessionToken = createSignedSessionToken(loginId);
    return sendJson(res, 200, {
      ok: true,
      sessionToken,
      user: { loginId, displayName: record.displayName, avatar: record.avatar, careerPath: record.careerPath }
    });
  }

  // 1. State & Laptop Bridge (Guests capped to Class #001 Free Preview until Sign Up / Login!)
  if (pathname === "/api/state" && req.method === "GET") {
    const clientCheckpoint = req.headers["x-kratius-checkpoint"];
    if (clientCheckpoint && !authUser) {
      tryRestoreSignedCheckpoint(String(clientCheckpoint));
    }
    const effectiveMax = authUser ? (db.unlockAll ? 500 : db.unlockedMax) : 1;
    return sendJson(res, 200, {
      isGuest: !authUser,
      authRequiredAfterClass1: !authUser && Boolean(db.solved && db.solved["1"]),
      user: authUser ? { loginId: authUser.loginId, displayName: authUser.displayName, avatar: authUser.avatar, careerPath: authUser.careerPath } : null,
      unlockedMax: effectiveMax,
      activeNum: authUser ? db.activeNum : 1,
      xp: db.xp,
      hintCost: HINT_COST,
      solved: db.solved,
      steps: db.steps,
      wrongAttempts: db.wrongAttempts,
      unlockAll: Boolean(authUser && db.unlockAll),
      checkpoint: signCheckpoint(),
      lastLaptopSignal: db.lastLaptopSignal,
      laptop: {
        hostname: os.hostname(),
        platform: `${os.type()} (${os.arch()})`,
        cpus: os.cpus().length,
        freeMemGB: (os.freemem() / (1024 ** 3)).toFixed(1)
      }
    });
  }

  // 2. Server-Enforced XP Hint Purchase (Deducts XP; blocks hint completely when XP <= 0!)
  if (pathname === "/api/use-hint" && req.method === "POST") {
    const body = await readJsonBody(req);
    const num = Number(body.classNum || db.activeNum || 1);
    if (!db.unlockAll && num > db.unlockedMax) {
      return sendJson(res, 403, { ok: false, message: "Class is locked!" });
    }

    if (db.xp <= 0) {
      return sendJson(res, 200, {
        ok: false,
        xpFinished: true,
        xp: 0,
        message: "⚠️ XP is finished (0 XP)! No hints can be displayed—solve steps on your own to earn XP again!"
      });
    }

    const deducted = Math.min(db.xp, HINT_COST);
    db.xp = Math.max(0, db.xp - HINT_COST);
    saveServerState();

    const proto = req.headers["x-forwarded-proto"] || "http";
    const hostHdr = req.headers.host || `127.0.0.1:${PORT}`;
    const spec = getHandsOnSpec(num, `${proto}://${hostHdr}`);
    return sendJson(res, 200, {
      ok: true,
      deducted,
      xp: db.xp,
      hint: `First complete the Step 1 & Step 2 puzzle checks in Tab 1. Then for Step 3: ${spec.hintText}`
    });
  }

  // 2b. Brain-Powered Bonus XP Flash Drill (+15 XP when answered accurately)
  if (pathname === "/api/bonus-drill" && req.method === "POST") {
    const body = await readJsonBody(req);
    if (body.passed === true) {
      db.xp += 15;
      saveServerState();
      return sendJson(res, 200, { ok: true, xp: db.xp });
    }
    return sendJson(res, 200, { ok: false, xp: db.xp });
  }

  // 3. Validate Typed Kali Command or Burp Repeater Packet (Step 3 Hands-On Verification!)
  if (pathname === "/api/hands-on" && req.method === "POST") {
    const body = await readJsonBody(req);
    const num = Number(body.classNum || db.activeNum || 1);
    if (!db.unlockAll && num > db.unlockedMax) {
      return sendJson(res, 403, { ok: false, output: "Class locked!" });
    }

    const currentSteps = db.steps[String(num)] || 0;
    if (currentSteps < 2 && num !== 1) {
      return sendJson(res, 200, {
        ok: false,
        output: `[HOLD ON] Solve the Tab 1 Thinking Puzzle for Class #${String(num).padStart(3, "0")} first (Steps 1 & 2) before running Step 3!`
      });
    }

    const proto = req.headers["x-forwarded-proto"] || "http";
    const hostHdr = req.headers.host || `127.0.0.1:${PORT}`;
    const spec = getHandsOnSpec(num, `${proto}://${hostHdr}`);
    const code = String(num).padStart(3, "0");

    if (spec.toolType === "terminal") {
      const cmd = String(body.command || "").trim();
      db.lastLaptopSignal = { source: "Kali CLI Console", classNum: num, method: cmd.split(" ")[0], timestamp: Date.now() };

      if (spec.validateCli(cmd)) {
        db.steps[String(num)] = 3;
        saveServerState();
        const flag = computeDynamicFlag(num);
        let simOut = "";
        if (spec.mode === "KALI_CURL_HEAD") {
          simOut = `HTTP/1.1 200 OK\nX-Kratius-Class: ${code}\nX-Kratius-Flag: ${flag}\nCache-Control: no-store`;
        } else if (spec.mode === "KALI_CLI_DECODE_GREP") {
          simOut = `audit_${code}.log:42:[ALERT] VERIFY_${code} matched -> Receipt: ${flag}`;
        } else if (spec.mode === "KALI_CLI_CHMOD") {
          simOut = `mode of 'id_rsa_${code}.key' changed from 0777 (rwxrwxrwx) to 0600 (rw-------)\n[HARDENED] Verification Flag: ${flag}`;
        } else {
          simOut = `Netid  State   Recv-Q  Send-Q  Local Address:Port   Process\ntcp    LISTEN  0       128     127.0.0.1:8090       node (loopback-safe)\n[SOCKET AUDIT OK] Verification Flag: ${flag}`;
        }
        return sendJson(res, 200, { ok: true, output: simOut, flag });
      }

      saveServerState();
      return sendJson(res, 200, {
        ok: false,
        output: `[CHECK SYNTAX] '${cmd}' didn't match Class #${code}'s required Linux task. Read the Step 3 objective carefully and type the exact command!`
      });
    }

    // Burp Repeater Packet Validation
    const rawPacket = String(body.rawPacket || "");
    db.lastLaptopSignal = { source: "Burp Repeater", classNum: num, method: (rawPacket.split(" ")[0] || "RAW"), timestamp: Date.now() };
    const check = spec.validateBurp(rawPacket);

    if (check.ok) {
      db.steps[String(num)] = 3;
      saveServerState();
      const flag = computeDynamicFlag(num);
      const respText = `HTTP/1.1 200 OK\nContent-Type: application/json\nX-Kratius-Class: ${code}\nX-Kratius-Flag: ${flag}\n\n{"status":"REPEATER_VERIFIED","message":"Clean request crafted! Submit X-Kratius-Flag below."}`;
      return sendJson(res, 200, { ok: true, output: respText, flag });
    }

    saveServerState();
    let diag = "HTTP/1.1 400 Bad Request\n\n";
    if (spec.mode === "BURP_REPEATER_POST") {
      if (!check.hasPost) diag = `HTTP/1.1 405 Method Not Allowed\n\nLine 1 still isn't 'POST /api/challenge/${num} HTTP/1.1'! Change GET to POST.`;
      else if (!check.hasJsonHdr) diag = "HTTP/1.1 415 Unsupported Media Type\n\nAdd header: Content-Type: application/json";
      else diag = 'HTTP/1.1 400 Bad Request\n\nLeave a blank line after headers, then include valid JSON body like {"verify":true}';
    } else {
      diag = `HTTP/1.1 400 Bad Request\n\nMissing required header 'X-Audit-Class: ${code}' in your Burp Repeater request!`;
    }
    return sendJson(res, 200, { ok: false, output: diag });
  }

  // 4. Real External WSL Kali / Burp Endpoint (/api/challenge/:num) still active for external laptop testing!
  if (pathname.startsWith("/api/challenge/")) {
    const num = Number(pathname.split("/").pop() || "0");
    if (!num || num < 1 || num > 500 || (!db.unlockAll && num > db.unlockedMax)) {
      return sendJson(res, 403, { error: "Class locked or invalid." });
    }
    const ua = req.headers["user-agent"] || "External-Tool";
    db.lastLaptopSignal = { source: /curl/i.test(ua) ? "Real WSL Kali curl" : "Real Browser / Burp", classNum: num, method: req.method, timestamp: Date.now() };

    if ((db.steps[String(num)] || 0) < 2 && num !== 1) {
      saveServerState();
      return sendJson(res, 400, { error: "Complete Tab 1 Thinking Puzzle Steps 1 & 2 first!" });
    }

    const proto = req.headers["x-forwarded-proto"] || "http";
    const hostHdr = req.headers.host || `127.0.0.1:${PORT}`;
    const spec = getHandsOnSpec(num, `${proto}://${hostHdr}`);
    const code = String(num).padStart(3, "0");
    if (spec.mode === "BURP_REPEATER_POST" && req.method !== "POST") {
      saveServerState();
      return sendJson(res, 405, { error: `Class #${code} requires a POST request!` });
    }
    if (spec.mode === "BURP_REPEATER_HEADER" && String(req.headers["x-audit-class"] || "") !== code) {
      saveServerState();
      return sendJson(res, 400, { error: `Send header X-Audit-Class: ${code}` });
    }

    db.steps[String(num)] = 3;
    saveServerState();
    const flag = computeDynamicFlag(num);
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "X-Kratius-Class": code,
      "X-Kratius-Flag": flag
    });
    if (req.method === "HEAD") return res.end();
    return res.end(JSON.stringify({ status: "OK", flagHeader: "Check X-Kratius-Flag header" }));
  }

  // 5. Record Workbench Puzzle Step
  if (pathname === "/api/step" && req.method === "POST") {
    const body = await readJsonBody(req);
    const num = Number(body.classNum || db.activeNum || 1);
    if (!db.unlockAll && num > db.unlockedMax) {
      return sendJson(res, 403, { error: "Class locked!" });
    }
    db.activeNum = num;
    const prevStep = db.steps[String(num)] || 0;
    const nextStep = Math.max(prevStep, Math.min(3, Number(body.step || 0)));
    if (nextStep > prevStep) {
      db.steps[String(num)] = nextStep;
      db.xp += 20;
    }
    saveServerState();
    return sendJson(res, 200, { ok: true, activeNum: db.activeNum, step: db.steps[String(num)] || 0, xp: db.xp });
  }

  // 6. Verify Flag
  if (pathname === "/api/verify-flag" && req.method === "POST") {
    const body = await readJsonBody(req);
    const num = Number(body.classNum || db.activeNum || 1);
    const submitted = String(body.flag || "").trim();

    if (!db.unlockAll && num > db.unlockedMax) return sendJson(res, 403, { ok: false, reason: "Class locked!" });
    if ((db.steps[String(num)] || 0) < 3 && !db.solved[String(num)]) {
      return sendJson(res, 400, { ok: false, reason: "Complete both the Thinking Puzzle and Step 3 Hands-On task first!" });
    }

    const expected = computeDynamicFlag(num);
    if (submitted === expected) {
      if (!db.solved[String(num)]) {
        db.solved[String(num)] = true;
        db.steps[String(num)] = 3;
        db.xp += 60;
        if (num >= db.unlockedMax && db.unlockedMax < 500) db.unlockedMax = num + 1;
      }
      saveServerState();
      return sendJson(res, 200, { ok: true, xp: db.xp, unlockedMax: db.unlockAll ? 500 : db.unlockedMax });
    }

    const misses = (db.wrongAttempts[String(num)] || 0) + 1;
    db.wrongAttempts[String(num)] = misses;
    saveServerState();
    return sendJson(res, 200, {
      ok: false,
      wrongAttempts: misses,
      reason: `Flag mismatch for Class #${String(num).padStart(3, "0")}! Complete Step 3 cleanly to generate this class's flag.`
    });
  }

  // 7. Reset
  if (pathname === "/api/reset" && req.method === "POST") {
    db = {
      unlockedMax: 1,
      activeNum: 1,
      xp: 0,
      solved: {},
      steps: {},
      wrongAttempts: {},
      customFlags: db.customFlags || {},
      unlockAll: false,
      lastLaptopSignal: null
    };
    saveServerState();
    return sendJson(res, 200, { ok: true });
  }

  // 8. Instructor Protected Endpoint
  if (pathname === "/api/instructor" && req.method === "POST") {
    const body = await readJsonBody(req);
    if (String(body.pin || "") !== INSTRUCTOR_PIN) return sendJson(res, 403, { ok: false, error: "Invalid Instructor PIN." });
    if (body.action === "toggle_unlock_all") db.unlockAll = !db.unlockAll;
    else if (body.action === "set_flag" && body.classNum && body.customFlag) db.customFlags[String(body.classNum)] = String(body.customFlag).trim();
    saveServerState();
    return sendJson(res, 200, { ok: true, unlockAll: db.unlockAll });
  }

  // 9. Strict Static Allowlist (UI files + studio neural audio/*.mp3 only)
  const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  if (!isAllowedStaticPath(relPath)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Not Found");
  }

  const filePath = path.join(ROOT, relPath);
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not Found");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(content);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Kratius Security Lab v5 listening on http://${HOST}:${PORT}`);
  if (!process.env.KRATIUS_INSTRUCTOR_PIN) {
    console.log(`[Instructor Notice] Auto-generated Instructor PIN for this run: ${INSTRUCTOR_PIN} (or set KRATIUS_INSTRUCTOR_PIN env var)`);
  }
});
