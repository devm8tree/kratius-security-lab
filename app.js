// Self-heal stale PWA Service Worker HTML caches immediately at startup!
(function selfHealStaleSwCache() {
  if ("caches" in window && !document.getElementById("auth-modal")) {
    Promise.all([
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))),
      "serviceWorker" in navigator
        ? navigator.serviceWorker.getRegistrations().then((regs) => Promise.all(regs.map((r) => r.unregister())))
        : Promise.resolve()
    ]).finally(() => {
      if (!sessionStorage.getItem("ksl_reloaded_v10")) {
        sessionStorage.setItem("ksl_reloaded_v10", "1");
        window.location.reload();
      }
    });
  }
})();

function onEl(id, evt, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(evt, fn);
}

const MISSIONS = window.KRATIUS_MISSIONS;
const CELEBRATIONS = window.KRATIUS_CELEBRATIONS;

let serverState = {
  unlockedMax: 1,
  activeNum: 1,
  xp: 0,
  hintCost: 20,
  solved: {},
  steps: {},
  wrongAttempts: {},
  unlockAll: false,
  lastLaptopSignal: null,
  laptop: null
};

let uiFilter = { tier: "all", track: "all", search: "" };
let voiceOn = true;
let activeNeuralAudio = null;
let neuralAudioToken = 0;
let demoRunning = false;
let idleAssistTimer = null;
let declinedAssistForClass = {};
let lastSeenSignalTs = 0;

/* STUDIO NEURAL AI VOICE ENGINE (Ava HD Neural MP3s — Zero Robot SAPI, Zero Mid-Sentence Cutoffs!) */
const NEURAL_CLIP_TEXT = {
  demo_1: "Watch my cursor step by step on Class 1. Every class uses a fresh security puzzle and hands-on tool, so you build real analytical instincts.",
  demo_2: "First, inspect the captured HTTP traffic on the left, and select the API status packet carrying the X-Audit header.",
  demo_3: "Click Decode Header. Notice it translates into plain text immediately—because Base64 is public formatting, never encryption!",
  demo_4: "Now switch to Tab 2 and type the header probe command by hand. Copy and paste are disabled so you master the syntax yourself.",
  demo_5: "There is your live flag! Submit it below to unlock Class 2, where you will switch to Burp Suite Repeater.",
  assist_guide: "Let's walk through this together. Focus on the highlighted security control in Tab 1 first, understand why it blocks unsafe input, and then complete your hands-on verification in Tab 2."
};

function stopNeuralAudio() {
  neuralAudioToken++;
  if (activeNeuralAudio) {
    try {
      activeNeuralAudio.pause();
      activeNeuralAudio.currentTime = 0;
    } catch (_) {}
    activeNeuralAudio = null;
  }
  const orb = document.getElementById("ai-orb");
  if (orb) orb.classList.remove("speaking");
}

function initNeuralVoiceStatus() {
  const lbl = document.getElementById("ai-state-label");
  if (lbl) lbl.textContent = "Voice: Ava Neural HD";
}

function setSubtitle(text, highlight = false) {
  const bar = document.getElementById("subtitle-bar");
  document.getElementById("subtitle-text").textContent = text;
  bar.classList.toggle("active-demo", highlight);
}

const audioBlobUrlCache = new Map();

// Fetches MP3 as a full Blob once and plays from blob: URL so servers/CDNs NEVER throw HTTP 206/416 Range errors!
async function getAudioBlobUrl(clipKey) {
  if (audioBlobUrlCache.has(clipKey)) return audioBlobUrlCache.get(clipKey);
  const res = await fetch(`audio/${clipKey}.mp3`, { cache: "force-cache" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  audioBlobUrlCache.set(clipKey, objUrl);
  return objUrl;
}

function playNeuralClip(clipKey, subtitleOverride, forceSpeak = false) {
  const caption = subtitleOverride || NEURAL_CLIP_TEXT[clipKey] || "";
  if (caption) setSubtitle(caption, forceSpeak || demoRunning);

  return new Promise(async (resolve) => {
    stopNeuralAudio();
    const myToken = neuralAudioToken;
    if (!voiceOn && !forceSpeak) {
      setTimeout(resolve, 1800);
      return;
    }

    const orb = document.getElementById("ai-orb");
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (myToken === neuralAudioToken) {
        if (orb) orb.classList.remove("speaking");
        activeNeuralAudio = null;
      }
      resolve();
    };

    try {
      const blobUrl = await getAudioBlobUrl(clipKey);
      if (myToken !== neuralAudioToken) {
        finish();
        return;
      }
      const audio = new Audio(blobUrl);
      activeNeuralAudio = audio;
      if (orb) orb.classList.add("speaking");

      audio.addEventListener("ended", () => setTimeout(finish, 260), { once: true });
      audio.addEventListener("error", () => setTimeout(finish, 1800), { once: true });
      setTimeout(finish, 35000);

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => setTimeout(finish, 1800));
      }
    } catch (_) {
      setTimeout(finish, 1800);
    }
  });
}

function pushAIMessage(text, kind = "ai") {
  const feed = document.getElementById("ai-feed");
  const div = document.createElement("div");
  const cls =
    kind === "user"
      ? "msg-user"
      : kind === "event"
      ? "msg-event"
      : kind === "warn"
      ? "msg-warn"
      : "msg-ai no-copy";
  div.className = `msg-bubble ${cls}`;
  if (cls.includes("no-copy")) {
    div.addEventListener("copy", (e) => e.preventDefault());
    div.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  div.textContent = text;
  feed.appendChild(div);
  feed.scrollTop = feed.scrollHeight;
  const isMentorVisible = document.body.classList.contains("mob-show-mentor");
  if (!isMentorVisible && window.innerWidth <= 1024) {
    const dot = document.getElementById("mentor-unread-dot");
    if (dot) dot.style.display = "block";
  }
  scheduleSmartAssistCheck();
}

/* STRICT ANTI-COPY / ANTI-PASTE FOR TERMINAL & BURP COMMANDS */
function attachAntiPasteToCommandInputs() {
  const termIn = document.getElementById("term-input");
  const burpIn = document.getElementById("burp-raw-input");

  [termIn, burpIn].forEach((el) => {
    if (!el) return;
    ["paste", "drop"].forEach((evtName) => {
      el.addEventListener(evtName, (e) => {
        e.preventDefault();
        if (el.id === "term-input") {
          writeTerm("[TYPE-BY-HAND] Paste is disabled in the terminal—type the command yourself!");
        }
        pushAIMessage("✍️ Paste is disabled for commands—type it out by hand to build real muscle memory!", "warn");
      });
    });
  });

  // Prevent copying command text from instructions, terminal output, or objective strip
  ["term-output", "active-step-text", "challenge-method-box", "challenge-url-box"].forEach((id) => {
    const node = document.getElementById(id);
    if (!node) return;
    node.classList.add("no-copy");
    node.addEventListener("copy", (e) => e.preventDefault());
    node.addEventListener("cut", (e) => e.preventDefault());
    node.addEventListener("contextmenu", (e) => e.preventDefault());
  });
}

/* =========================================================================
   HYBRID MULTI-USER AUTHENTICATION VAULT (PBKDF2-SHA256 + SERVER + SUPABASE)
   ========================================================================= */
const AUTH_VAULT_KEY = "kratius_accounts_vault_v10";
const AUTH_SESSION_KEY = "kratius_active_session_v10";
const SUPABASE_CFG_KEY = "kratius_supabase_cfg_v10";

function getActiveSession() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function setActiveSession(sessObj) {
  if (!sessObj) localStorage.removeItem(AUTH_SESSION_KEY);
  else localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sessObj));
}

function isLoggedIn() {
  const s = getActiveSession();
  return Boolean(s && s.loginId);
}

function getAuthHeaders(extra = {}) {
  const s = getActiveSession();
  const h = { ...extra };
  if (s && s.sessionToken) h["X-Kratius-Session"] = s.sessionToken;
  return h;
}

function loadAccountsVault() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_VAULT_KEY) || "{}");
  } catch (_) {
    return {};
  }
}

function saveAccountsVault(v) {
  localStorage.setItem(AUTH_VAULT_KEY, JSON.stringify(v));
}

async function derivePbkdf2Hex(password, saltHex) {
  const enc = new TextEncoder();
  const keyMat = await window.crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const saltBytes = new Uint8Array(saltHex.match(/.{1,2}/g).map((b) => parseInt(b, 16)));
  const bits = await window.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: 100000, hash: "SHA-256" },
    keyMat,
    256
  );
  return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const DEFAULT_SUPABASE_CONFIG = {
  url: "https://sjguforroazhxgyzdrju.supabase.co",
  anonKey: "sb_publishable_U7ijQrEsO9w5TN98cAERZg_zPk1wl7-"
};

function getSupabaseConfig() {
  try {
    const cfg = JSON.parse(localStorage.getItem(SUPABASE_CFG_KEY) || "null");
    if (cfg && cfg.url && cfg.anonKey) return cfg;
  } catch (_) {}
  return DEFAULT_SUPABASE_CONFIG;
}

function detectClientDeviceInfo() {
  const ua = navigator.userAgent || "";
  const isIpad = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const isIphone = /iPhone|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isWin = /Windows/i.test(ua);
  const isMac = /Macintosh|Mac OS X/i.test(ua) && !isIpad;
  const isLinux = /Linux/i.test(ua) && !isAndroid;

  const browser = /Edg\//i.test(ua)
    ? "Edge"
    : /OPR\//i.test(ua)
    ? "Opera"
    : /Firefox\//i.test(ua)
    ? "Firefox"
    : /Chrome\//i.test(ua) || /CriOS\//i.test(ua)
    ? "Chrome"
    : /Safari\//i.test(ua)
    ? "Safari"
    : "Web Browser";

  let deviceTitle = "💻 Desktop Device";
  let osLabel = "Web OS";
  if (isIphone) {
    deviceTitle = "📱 iPhone";
    osLabel = "iOS";
  } else if (isIpad) {
    deviceTitle = "📱 iPad";
    osLabel = "iPadOS";
  } else if (isAndroid) {
    const ver = (ua.match(/Android\s([\d.]+)/i) || [])[1];
    deviceTitle = /Mobile/i.test(ua) ? "📱 Android Phone" : "📱 Android Tablet";
    osLabel = ver ? `Android ${ver}` : "Android";
  } else if (isWin) {
    deviceTitle = "💻 Windows PC";
    osLabel = "Windows";
  } else if (isMac) {
    deviceTitle = "💻 MacBook / macOS";
    osLabel = "macOS";
  } else if (isLinux) {
    deviceTitle = "🐧 Linux Desktop";
    osLabel = "Linux";
  }

  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory ? `${navigator.deviceMemory}GB RAM` : `${window.screen.width}×${window.screen.height}`;
  return {
    title: `${deviceTitle} • ${browser}`,
    specs: `${osLabel} • ${cores} Cores • ${mem}`
  };
}

function getDeviceLabel() {
  return detectClientDeviceInfo().title;
}

function reportAdminEvent(event, extra = {}) {
  const cfg = getSupabaseConfig();
  if (!cfg || !cfg.url) return;
  const sess = getActiveSession();
  const prof = loadProfile();
  const payload = {
    event,
    displayName: extra.displayName || (sess && sess.displayName) || prof.name || "Guest Trainee",
    loginId: extra.loginId || (sess && sess.loginId) || "guest",
    careerPath: extra.careerPath || (sess && sess.careerPath) || prof.path || "Full-Stack Cyber",
    xp: serverState.xp || 0,
    solvedCount: getSolvedCount(),
    device: getDeviceLabel(),
    ...extra
  };
  fetch(`${cfg.url.replace(/\/$/, "")}/functions/v1/kratius-admin-telemetry`, {
    method: "POST",
    headers: { apikey: cfg.anonKey, "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  }).catch(() => {});
}

async function syncProgressToSupabase(dbObj) {
  const cfg = getSupabaseConfig();
  const sess = getActiveSession();
  if (!cfg || !sess || !sess.sbAccessToken || !sess.sbUserId) return;
  try {
    await fetch(`${cfg.url.replace(/\/$/, "")}/rest/v1/kratius_learners`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${sess.sbAccessToken}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates"
      },
      body: JSON.stringify({
        user_id: sess.sbUserId,
        username: sess.displayName || sess.loginId,
        avatar: sess.avatar || "🛡",
        career_path: sess.careerPath || "Full-Stack Cyber",
        xp: dbObj.xp || 0,
        unlocked_max: dbObj.unlockedMax || 1,
        active_num: dbObj.activeNum || 1,
        solved_count: Object.keys(dbObj.solved || {}).filter((k) => dbObj.solved[k]).length,
        streak_days: Number((JSON.parse(localStorage.getItem(STREAK_KEY) || "{}").count) || 1),
        certificates: typeof loadEarnedCertificates === "function" ? loadEarnedCertificates() : [],
        solved: dbObj.solved || {},
        steps: dbObj.steps || {},
        updated_at: new Date().toISOString()
      })
    });
  } catch (_) {}
}

/* STATE HELPERS (Guests play Class #001 Free; Classes #002-#300 require Account Login!) */
function getMissionByNum(num) {
  return MISSIONS[num - 1] || MISSIONS[0];
}
function getMission() {
  return getMissionByNum(serverState.activeNum || 1);
}
function getSolvedCount() {
  return Object.keys(serverState.solved || {}).filter((k) => serverState.solved[k]).length;
}
function getStepFor(num) {
  return Number((serverState.steps && serverState.steps[String(num)]) || 0);
}
function isSolved(num) {
  return Boolean(serverState.solved && serverState.solved[String(num)]);
}
function isUnlocked(num) {
  if (num === 1) return true;
  if (!isLoggedIn()) return false;
  return Boolean(serverState.unlockAll || num <= (serverState.unlockedMax || 1));
}

const CHECKPOINT_KEY = "kratius_signed_checkpoint_v5";
const GUEST_STORE_KEY = "kratius_guest_db_v10";
let isStaticHosted = /\.github\.io$|\.pages\.dev$|\.netlify\.app$/i.test(window.location.hostname);

function getActiveDbStorageKey() {
  const sess = getActiveSession();
  return sess && sess.loginId ? `kratius_user_db_v10_${sess.loginId}` : GUEST_STORE_KEY;
}

function createFreshDbObject() {
  const saltArr = new Uint8Array(12);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(saltArr);
  const salt = Array.from(saltArr).map((b) => b.toString(16).padStart(2, "0")).join("");
  return {
    salt,
    unlockedMax: 1,
    activeNum: 1,
    xp: 0,
    hintCost: 20,
    solved: {},
    steps: {},
    wrongAttempts: {},
    unlockAll: false,
    lastLaptopSignal: null
  };
}

function loadStaticDb() {
  try {
    const raw = localStorage.getItem(getActiveDbStorageKey());
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return createFreshDbObject();
}

function saveStaticDb(dbObj) {
  localStorage.setItem(getActiveDbStorageKey(), JSON.stringify(dbObj));
  syncProgressToSupabase(dbObj);
}

async function computeRuntimeFlag(num, salt, unlockedMax) {
  const msg = new TextEncoder().encode(`ksl-rt-${salt}-c${num}-m${unlockedMax}`);
  const buf = await window.crypto.subtle.digest("SHA-256", msg);
  const hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 8).toUpperCase();
  return `KSL-${String(num).padStart(3, "0")}-${hex}`;
}

function staticHandsOnSpec(classNum) {
  const mode = (classNum - 1) % 6;
  const code = String(classNum).padStart(3, "0");
  const base = window.location.origin;
  if (mode === 0) {
    return {
      mode: "KALI_CURL_HEAD",
      toolType: "terminal",
      hintText: `In the Kali terminal, type by hand: curl -I ${base}/api/challenge/${classNum}`,
      validateCli: (cmd) => /^curl\s+(-I|--head)\s+(https?:\/\/[^\s/]+)?(\/[^\s]*)?\/api\/challenge\/(\d+)\s*$/i.test(cmd.trim()) && cmd.includes(String(classNum))
    };
  }
  if (mode === 1) {
    return {
      mode: "BURP_REPEATER_POST",
      toolType: "burp",
      hintText: `In Tab 2 (Burp Repeater), change line 1 from GET to POST, add 'Content-Type: application/json', include JSON body {"verify":true}, and click Send!`,
      validateBurp: (rawReq) => {
        const first = (rawReq.trim().split(/\r?\n/)[0] || "");
        const hasPost = /^POST\s+.*\/api\/challenge\//i.test(first) && first.includes(String(classNum));
        const hasJsonHdr = /content-type:\s*application\/json/i.test(rawReq);
        const bodyStr = (rawReq.split(/\r?\n\r?\n/)[1] || "").trim();
        let validJson = false;
        try { validJson = Boolean(bodyStr && JSON.parse(bodyStr)); } catch (_) {}
        return { ok: hasPost && hasJsonHdr && validJson, hasPost, hasJsonHdr, validJson };
      }
    };
  }
  if (mode === 2) {
    return {
      mode: "KALI_CLI_DECODE_GREP",
      toolType: "terminal",
      hintText: `In the Kali terminal, type by hand: grep "VERIFY_${code}" audit_${code}.log`,
      validateCli: (cmd) => /^grep\s+(-i\s+)?["']?VERIFY_/i.test(cmd.trim()) && cmd.includes(`VERIFY_${code}`) && cmd.includes(`audit_${code}.log`)
    };
  }
  if (mode === 3) {
    return {
      mode: "BURP_REPEATER_HEADER",
      toolType: "burp",
      hintText: `In Tab 2 (Burp Repeater), add header line 'X-Audit-Class: ${code}' right below Host and click Send!`,
      validateBurp: (rawReq) => ({ ok: new RegExp(`x-audit-class:\\s*${code}\\b`, "i").test(rawReq) })
    };
  }
  if (mode === 4) {
    return {
      mode: "KALI_CLI_CHMOD",
      toolType: "terminal",
      hintText: `In the Kali terminal, lock permissions by typing: chmod 600 id_rsa_${code}.key`,
      validateCli: (cmd) => new RegExp(`^chmod\\s+0?600\\s+id_rsa_${code}\\.key$`).test(cmd.trim())
    };
  }
  return {
    mode: "KALI_CLI_SOCKETS",
    toolType: "terminal",
    hintText: `In the Kali terminal, inspect listening sockets by typing: ss -tulnp`,
    validateCli: (cmd) => /^ss\s+-[tulnp]{3,6}$/.test(cmd.trim())
  };
}

async function apiGetState() {
  if (!isStaticHosted) {
    try {
      const savedToken = localStorage.getItem(CHECKPOINT_KEY) || "";
      const res = await fetch("/api/state", {
        headers: getAuthHeaders(savedToken ? { "X-Kratius-Checkpoint": savedToken } : {})
      });
      if (res.ok) {
        serverState = await res.json();
        if (serverState.checkpoint) localStorage.setItem(CHECKPOINT_KEY, serverState.checkpoint);
        return serverState;
      }
    } catch (_) {}
    isStaticHosted = true;
  }

  const sdb = loadStaticDb();
  saveStaticDb(sdb);
  const logged = isLoggedIn();
  const devInfo = detectClientDeviceInfo();
  serverState = {
    ...sdb,
    isGuest: !logged,
    activeNum: logged ? (sdb.activeNum || 1) : 1,
    unlockedMax: logged ? (sdb.unlockAll ? 500 : sdb.unlockedMax) : 1,
    laptop: {
      hostname: devInfo.title,
      customSpecs: devInfo.specs
    }
  };
  return serverState;
}

async function apiRecordStep(classNum, step) {
  if (!isLoggedIn() && classNum > 1) return;
  if (isStaticHosted) {
    const sdb = loadStaticDb();
    if (!sdb.unlockAll && classNum > sdb.unlockedMax) return;
    sdb.activeNum = classNum;
    const prev = sdb.steps[String(classNum)] || 0;
    const next = Math.max(prev, Math.min(3, Number(step || 0)));
    if (next > prev) {
      sdb.steps[String(classNum)] = next;
      sdb.xp += 20;
    }
    saveStaticDb(sdb);
    await apiGetState();
    return;
  }
  const res = await fetch("/api/step", {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ classNum, step })
  });
  if (res.ok) {
    const data = await res.json();
    serverState.activeNum = data.activeNum;
    serverState.steps[String(classNum)] = data.step;
    serverState.xp = data.xp;
  }
}

async function advanceStep(minStep, quietChatNote) {
  const m = getMission();
  const prev = getStepFor(m.num);
  if (prev < minStep) {
    await apiRecordStep(m.num, minStep);
    renderHUDHeader();
    renderMissionNav();
    pushAIMessage(`⚡ +20 XP — Step ${minStep}/3 Unlocked`, "event");
    if (quietChatNote) pushAIMessage(quietChatNote, "ai");
  } else if (quietChatNote && !demoRunning) {
    pushAIMessage(quietChatNote, "ai");
  }
}

/* PAID HINT SYSTEM: DEDUCTS XP EVERY TIME; BLOCKS HINTS WHEN XP IS FINISHED! */
async function requestPaidHint() {
  const m = getMission();
  let data;
  if (isStaticHosted) {
    const sdb = loadStaticDb();
    if (sdb.xp <= 0) {
      data = { ok: false, xpFinished: true, xp: 0, message: "⚠️ XP is finished (0 XP)! No hints can be displayed—solve steps on your own to earn XP again!" };
    } else {
      const deducted = Math.min(sdb.xp, 20);
      sdb.xp = Math.max(0, sdb.xp - 20);
      saveStaticDb(sdb);
      const spec = staticHandsOnSpec(m.num);
      data = { ok: true, deducted, xp: sdb.xp, hint: `First complete the Step 1 & Step 2 puzzle checks in Tab 1. Then for Step 3: ${spec.hintText}` };
    }
  } else {
    const res = await fetch("/api/use-hint", {
      method: "POST",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ classNum: m.num })
    });
    data = await res.json();
  }
  await apiGetState();
  renderHUDHeader();

  if (!data.ok || data.xpFinished) {
    pushAIMessage(
      data.message || "⚠️ XP is finished (0 XP)! No hints can be displayed—solve steps on your own to earn XP!",
      "warn"
    );
    return;
  }

  pushAIMessage(`💸 -${data.deducted} XP deducted for Hint (Remaining XP: ${data.xp} XP)`, "warn");
  pushAIMessage(`💡 Hint for Class #${m.code}: ${data.hint} (Remember: type commands by hand—no copy/paste!)`, "ai");
}

/* CONDITIONAL SMART ASSIST (Only asks after solved >= 3 classes AND still has XP) */
function maybeOfferSmartAssist(msg) {
  const m = getMission();
  const solvedCount = getSolvedCount();
  if (m.num === 1 || isSolved(m.num) || demoRunning) return;
  if (solvedCount < 3 || serverState.xp <= 0 || declinedAssistForClass[m.num]) return;

  const bar = document.getElementById("assist-offer-bar");
  document.getElementById("assist-offer-msg").textContent =
    msg ||
    `Since you've already solved ${solvedCount} classes, want me to walk the mouse through the Tab 1 puzzle on Class #${m.code}?`;
  bar.style.display = "flex";
}

function hideAssistOffer() {
  document.getElementById("assist-offer-bar").style.display = "none";
}

function scheduleSmartAssistCheck() {
  if (idleAssistTimer) clearTimeout(idleAssistTimer);
  idleAssistTimer = setTimeout(() => {
    if (demoRunning) return;
    const m = getMission();
    if (isSolved(m.num)) return;
    if (getSolvedCount() >= 3 && getStepFor(m.num) < 2 && serverState.xp > 0) {
      maybeOfferSmartAssist();
    }
  }, 35000);
}

document.getElementById("accept-assist-btn").addEventListener("click", () => {
  hideAssistOffer();
  runHumanGuidedAssist(false);
});

document.getElementById("decline-assist-btn").addEventListener("click", () => {
  declinedAssistForClass[getMission().num] = true;
  hideAssistOffer();
  pushAIMessage("Awesome—take your time thinking it through!");
});

/* HEADER, TAB 2 TOOL SWITCHER, & SIDEBAR RENDER */
const MECHANIC_LABELS = {
  "header-hunt": "Packet & Header Hunt",
  "method-composer": "HTTP Method Composer",
  "url-cipher-lab": "URL & Encoding Cipher",
  "header-detective": "Header Risk Detective",
  "kali-perm-audit": "Kali Permission Audit",
  "rbac-matrix": "Route Firewall Matrix",
  "encoding-context": "Output Escaping Lab",
  "cookie-architect": "Cookie Flag Architect",
  "idor-code-review": "Controller Code Audit",
  "sql-param-lab": "SQL Parameter Builder",
  "jwt-claim-auditor": "Token Claim Auditor",
  "cors-csp-hardener": "CORS & Policy Hardener",
  "phishing-spotter": "📧 Phishing Email Spotter",
  "packet-inspector": "🦈 Mini Wireshark Inspector",
  "firewall-builder": "🧱 Firewall Rule Builder"
};

function getStepSummaryText(m, step, solved) {
  if (solved) {
    return `Class #${m.code} Solved! Open Class #${String(Math.min(500, m.num + 1)).padStart(3, "0")} on the left!`;
  }
  if (step === 0) return `Step 1 (Think): Solve Part 1 of the "${MECHANIC_LABELS[m.mechanic]}" puzzle below.`;
  if (step === 1) return `Step 2 (Verify Logic): Complete the security reasoning check in Step 2 below.`;
  return `Step 3 (${m.challengeMode}): ${m.challengePrompt}`;
}

function renderHandsOnToolPane() {
  const m = getMission();
  const tabBtn = document.getElementById("tab-btn-terminal");
  const kaliView = document.getElementById("kali-tool-view");
  const burpView = document.getElementById("burp-tool-view");

  if (m.toolKind === "burp") {
    const hostPart = window.location.host || "127.0.0.1:8090";
    tabBtn.textContent = "2. 🦊 Burp Suite Repeater";
    kaliView.style.display = "none";
    burpView.style.display = "grid";
    document.getElementById("burp-raw-input").value =
      `GET /api/challenge/${m.num} HTTP/1.1\nHost: ${hostPart}\nUser-Agent: Mozilla/5.0 (Chrome)\nAccept: application/json\n\n`;
    document.getElementById("burp-raw-output").textContent =
      `Goal (${m.challengeMode}):\n${m.challengePrompt}`;
  } else {
    tabBtn.textContent = "2. 💻 WSL Kali Terminal";
    kaliView.style.display = "flex";
    burpView.style.display = "none";
  }
}

function renderLaptopWidget() {
  const lap = serverState.laptop;
  if (lap) {
    document.getElementById("laptop-host").textContent = lap.customSpecs
      ? lap.hostname
      : `💻 ${lap.hostname}`;
    document.getElementById("laptop-specs").textContent = lap.customSpecs
      ? lap.customSpecs
      : `${lap.platform} • ${lap.cpus} Cores • ${lap.freeMemGB}GB Free`;
  }
  const sig = serverState.lastLaptopSignal;
  if (sig) {
    document.getElementById("laptop-signal").textContent = `📡 ${sig.source} [${sig.method || "ACT"}] → #${String(sig.classNum).padStart(3, "0")}`;
    if (lastSeenSignalTs && sig.timestamp > lastSeenSignalTs && !demoRunning) {
      pushAIMessage(`📡 Activity Verified: ${sig.source} on Class #${String(sig.classNum).padStart(3, "0")}!`, "event");
    }
    lastSeenSignalTs = sig.timestamp;
  }
}

function renderHUDHeader() {
  const m = getMission();
  const step = getStepFor(m.num);
  const solved = isSolved(m.num);
  const unlockedMax = serverState.unlockAll ? 500 : serverState.unlockedMax || 1;
  const cost = serverState.hintCost || 20;

  const logged = isLoggedIn();
  document.getElementById("xp-display").textContent = logged
    ? `${serverState.xp} XP • ${unlockedMax} / 500 Unlocked`
    : `${serverState.xp} XP • Guest Preview (#001 Free)`;
  document.getElementById("xp-fill").style.width = `${Math.max(1, Math.round((unlockedMax / 500) * 100))}%`;

  const authBtn = document.getElementById("sidebar-auth-btn");
  if (authBtn) {
    authBtn.textContent = logged ? `✓ @${getActiveSession().loginId}` : `🔐 Sign Up`;
  }
  const mobXp = document.getElementById("mob-xp-mini");
  if (mobXp) {
    mobXp.textContent = `${serverState.xp} XP • Class #${m.code}`;
  }
  const mobAuth = document.getElementById("mob-auth-mini-btn");
  if (mobAuth) {
    mobAuth.textContent = logged ? `✓ @${getActiveSession().loginId}` : `🔐 Sign Up`;
  }

  const hintChip = document.getElementById("buy-hint-chip");
  if (hintChip) {
    hintChip.textContent = serverState.xp > 0 ? `💡 Use Hint (-${cost} XP)` : `🚫 Hint Locked (0 XP)`;
  }

  const lvlChip = document.getElementById("mission-level");
  lvlChip.textContent = m.level === "Master Class" ? "👑 Master Class" : m.level;
  lvlChip.classList.toggle("master-chip", m.level === "Master Class");

  document.getElementById("mission-mechanic").textContent = `🧩 ${MECHANIC_LABELS[m.mechanic]}`;
  document.getElementById("mission-tool").textContent = m.toolKind === "burp" ? `🦊 Burp Repeater` : `💻 WSL Kali CLI`;
  document.getElementById("mission-title").textContent = m.title;

  document.getElementById("auto-demo-btn").style.display = m.num === 1 ? "inline-block" : "none";
  document.getElementById("active-step-text").textContent = getStepSummaryText(m, step, solved);

  const dotsEl = document.getElementById("step-dots");
  dotsEl.innerHTML = "";
  [0, 1, 2].forEach((idx) => {
    const d = document.createElement("div");
    const isDone = solved || idx < step;
    const isCur = !solved && idx === step;
    d.className = `step-dot ${isDone ? "done" : isCur ? "active" : ""}`;
    d.textContent = isDone ? "✓" : idx + 1;
    dotsEl.appendChild(d);
  });

  renderLaptopWidget();
  if (typeof updateGuidedJourneyUI === "function") updateGuidedJourneyUI(m, step, solved);
  if (typeof updatePathRecommendationChip === "function") updatePathRecommendationChip(m);
  if (typeof renderSkillsAndBadges === "function") renderSkillsAndBadges();
  if (typeof renderRoadmapGrid === "function") renderRoadmapGrid();
  if (typeof loadCurrentClassNote === "function") loadCurrentClassNote();
}

function renderMissionNav() {
  const nav = document.getElementById("mission-nav");
  nav.innerHTML = "";
  const q = uiFilter.search.toLowerCase().trim();

  const filtered = MISSIONS.filter((m) => {
    if (uiFilter.tier !== "all" && m.level !== uiFilter.tier) return false;
    if (uiFilter.track !== "all" && String(m.trackId) !== String(uiFilter.track)) return false;
    if (q && !m.title.toLowerCase().includes(q) && !MECHANIC_LABELS[m.mechanic].toLowerCase().includes(q)) return false;
    return true;
  });

  const frag = document.createDocumentFragment();
  filtered.forEach((m) => {
    const unlocked = isUnlocked(m.num);
    const solved = isSolved(m.num);

    const btn = document.createElement("button");
    btn.className = [
      "mission-item",
      m.level === "Master Class" ? "master-item" : "",
      m.num === serverState.activeNum ? "active" : "",
      unlocked ? "" : "locked"
    ].join(" ");

    let badge = !isLoggedIn() && m.num > 1
      ? `<span class="lock-badge">🔐 Account</span>`
      : `<span class="lock-badge">🔒 Locked</span>`;
    if (solved) badge = `<span class="done-badge">★ Solved</span>`;
    else if (unlocked) badge = `<span class="open-badge">▶ ${m.toolKind === "burp" ? "Burp" : "Kali"}</span>`;

    const tierTag = m.level === "Master Class"
      ? `<span class="master-label">👑 Master • T${m.trackId}</span>`
      : `<span>${m.level} • T${m.trackId}</span>`;

    btn.innerHTML = `
      <div class="mission-item-top">${tierTag}${badge}</div>
      <strong>${m.title}</strong>
    `;

    btn.addEventListener("click", async () => {
      if (demoRunning) return;
      if (!isLoggedIn() && m.num > 1) {
        openAuthModal(
          "signup",
          isSolved(1)
            ? `🎉 Awesome job clearing Class #001! Create your free account (or Log In) to save your ${serverState.xp} XP and unlock Classes #002–#500!`
            : `🔐 Classes #002–#500 require a free Kratius Academy account! Try Class #001 free, or Sign Up / Log In now.`
        );
        return;
      }
      if (!isUnlocked(m.num)) {
        const cur = String(serverState.unlockedMax || 1).padStart(3, "0");
        pushAIMessage(`Class #${m.code} is locked 🔒! Finish Class #${cur} first.`);
        return;
      }
      setMobileScreen("workbench");
      await selectMission(m.num, true);
    });
    frag.appendChild(btn);
  });
  nav.appendChild(frag);
}

function activateStageTab(tabName) {
  document.querySelectorAll(".stage-tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tabName));
  document.querySelectorAll(".stage-pane").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
}

async function selectMission(num, announce = false) {
  if (!isLoggedIn() && num > 1) {
    openAuthModal("signup", "🔐 Class #001 is free for Guests! Create a free account (or Log In) to unlock Class #002–#500.");
    return;
  }
  stopNeuralAudio();
  if (typeof closeLessonGuideModal === "function") closeLessonGuideModal();
  hideAssistOffer();
  const switchedClass = serverState.activeNum !== num;
  await apiRecordStep(num, getStepFor(num));
  activateStageTab("sim");
  renderMissionNav();
  renderHUDHeader();
  renderHandsOnToolPane();
  renderSimulator();
  const m = getMission();
  if (switchedClass) {
    const termOut = document.getElementById("term-output");
    if (termOut) termOut.innerHTML = "";
    writeTerm(`Kratius Academy CLI — Ready for Class #${m.code} (${m.challengeMode}). Type commands by hand!`);
  }
  setSubtitle(`Class #${m.code} (${MECHANIC_LABELS[m.mechanic]}): Solve the puzzle first, then complete ${m.challengeMode}!`, false);

  if (announce) {
    pushAIMessage(
      `Class #${m.code} uses ${MECHANIC_LABELS[m.mechanic]} + ${m.challengeMode} (${m.toolKind === "burp" ? "Burp Repeater—no curl needed!" : "type Linux command by hand!"}).`
    );
  }
  maybePromptStudyVibe(m.num);
}

/* =========================================================================
   12 DISTINCT SMART-THINKING PUZZLES
   ========================================================================= */
function renderSimulator() {
  const m = getMission();
  const pane = document.getElementById("tab-sim");
  const slot = m.correctSlot;

  // 13. PHISHING-SPOTTER (Interactive Suspicious Email Inspector!)
  if (m.mechanic === "phishing-spotter") {
    const flags = [
      { txt: `From: IT Payroll Support <payroll@kratius-corp.com>  (Reply-To: urgent-verify@kratiuz-pay-login.ru)`, bad: true },
      { txt: `Date: Tue, 15 Dec 2026 09:14:00 +0000`, bad: false },
      { txt: `Message-ID: <mail-${m.code}@relay.internal>`, bad: false }
    ];
    flags.splice(slot, 0, { txt: `Link: https://kratiuz-pay-login.ru/sso/reset?class=${m.code}  ("Act in 15 mins or account locked!")`, bad: true });

    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. Inspect Suspicious Corporate Email (Click Any Phishing Red Flag)</h4>
          <div id="ph-list"></div>
        </div>
        <div class="sim-box">
          <h4>2. Choose the Safe SOC Analyst Action</h4>
          <div id="ph-status" class="code-view">Click a spoofed Reply-To or lookalike domain line in Panel 1 first!</div>
          <div id="ph-quiz" style="display:none;">
            <button class="choice-btn" data-ok="0">Click the link in incognito mode and enter a test password</button>
            <button class="choice-btn" data-ok="1">Report &amp; quarantine the email, verify via official domain, and block the lookalike domain</button>
            <button class="choice-btn" data-ok="0">Reply directly to the sender asking if it is legitimate</button>
          </div>
          <div id="ph-fb" class="puzzle-feedback" style="display:none;"></div>
        </div>
      </div>
    `;
    const list = document.getElementById("ph-list");
    flags.forEach((f) => {
      const r = document.createElement("div");
      r.className = "pkt-row";
      r.textContent = f.txt;
      r.addEventListener("click", () => {
        pane.querySelectorAll(".pkt-row").forEach((x) => x.classList.remove("selected"));
        r.classList.add("selected");
        if (f.bad) {
          document.getElementById("ph-status").textContent = "🚨 Red Flag Caught! Lookalike domain ('kratiuz-pay-login.ru') + urgency pressure = classic credential phishing.";
          document.getElementById("ph-quiz").style.display = "block";
          advanceStep(1, "Phishing indicator caught! Now pick the safest SOC response.");
        } else {
          document.getElementById("ph-status").textContent = "That header line looks normal—look closely at Reply-To and the clickable domain spelling!";
        }
      });
      list.appendChild(r);
    });
    pane.querySelectorAll(".choice-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const fb = document.getElementById("ph-fb");
        fb.style.display = "block";
        if (b.dataset.ok === "1") {
          b.classList.add("correct");
          fb.textContent = `Spot on SOC instincts! Next in Tab 2: ${m.challengePrompt}`;
          advanceStep(2, `Phishing neutralized! Open Tab 2 for: ${m.challengeMode}`);
        } else {
          b.classList.add("wrong");
          fb.textContent = "Never click suspicious lookalike links or reply to spoofed addresses—quarantine and verify out-of-band!";
        }
      });
    });
    return;
  }

  // 14. PACKET-INSPECTOR (Mini Wireshark Frame Capture Table!)
  if (m.mechanic === "packet-inspector") {
    const frames = [
      { label: `#101  10.0.1.15 → 10.0.1.1   DNS   Standard query A api.kratius.local`, bad: false, detail: "Normal internal DNS lookup over UDP/53." },
      { label: `#102  10.0.1.15 → 93.184.216.34  TLSv1.3  Application Data (Encrypted)`, bad: false, detail: "Encrypted HTTPS session on TCP/443 — payload protected." }
    ];
    frames.splice(slot, 0, {
      label: `#103  10.0.1.15 → 198.51.100.77  HTTP  POST /login (Cleartext pwd=Admin${m.code}!)`,
      bad: true,
      detail: `🚨 CLEARTEXT CREDENTIAL LEAK ON TCP/80!\nPayload visible on wire: user=ops&pwd=Admin${m.code} (Zero TLS encryption!)`
    });

    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. 🦈 Mini Wireshark Capture — Click the Unsafe Network Frame</h4>
          <div id="pk-list"></div>
        </div>
        <div class="sim-box">
          <h4>2. Frame Inspector &amp; Remediation</h4>
          <div id="pk-detail" class="code-view">Select a captured packet frame in Panel 1 to inspect its wire payload...</div>
          <div id="pk-quiz" style="display:none;">
            <button class="choice-btn" data-ok="0">Hide the password using Base64 over plain HTTP port 80</button>
            <button class="choice-btn" data-ok="1">Enforce HTTPS (TLS 1.3) + HSTS so credentials are always encrypted in transit</button>
            <button class="choice-btn" data-ok="0">Disable DNS on the network</button>
          </div>
          <div id="pk-fb" class="puzzle-feedback" style="display:none;"></div>
        </div>
      </div>
    `;
    const list = document.getElementById("pk-list");
    frames.forEach((fr) => {
      const r = document.createElement("div");
      r.className = "pkt-row";
      r.textContent = fr.label;
      r.addEventListener("click", () => {
        pane.querySelectorAll(".pkt-row").forEach((x) => x.classList.remove("selected"));
        r.classList.add("selected");
        document.getElementById("pk-detail").textContent = fr.detail;
        if (fr.bad) {
          document.getElementById("pk-quiz").style.display = "block";
          advanceStep(1, "Cleartext packet spotted in capture! Pick the right transport fix.");
        }
      });
      list.appendChild(r);
    });
    pane.querySelectorAll(".choice-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const fb = document.getElementById("pk-fb");
        fb.style.display = "block";
        if (b.dataset.ok === "1") {
          b.classList.add("correct");
          fb.textContent = `Clean packet analysis! Next in Tab 2: ${m.challengePrompt}`;
          advanceStep(2, `Transport secured! Open Tab 2 for: ${m.challengeMode}`);
        } else {
          b.classList.add("wrong");
          fb.textContent = "Base64 is NOT encryption—only TLS/HTTPS with HSTS protects credentials on the wire!";
        }
      });
    });
    return;
  }

  // 15. FIREWALL-BUILDER (Interactive Ingress Policy Hardening!)
  if (m.mechanic === "firewall-builder") {
    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. 🧱 Harden Server Ingress Firewall Rules (Class #${m.code})</h4>
          <label style="font-size:0.74rem;">TCP Port 443 (Public HTTPS Web App):</label>
          <select id="fw-443" class="sim-select">
            <option value="">-- Choose Rule --</option>
            <option value="allow_all">ALLOW from 0.0.0.0/0 (Public Web Users)</option>
            <option value="deny_all">DENY ALL</option>
          </select>
          <label style="font-size:0.74rem;">TCP Port 5432 (Internal Postgres Database):</label>
          <select id="fw-db" class="sim-select">
            <option value="">-- Choose Rule --</option>
            <option value="allow_all">ALLOW from 0.0.0.0/0 (Entire Internet)</option>
            <option value="internal_only">ALLOW strictly from 10.0.0.0/8 (App Subnet Only)</option>
          </select>
          <label style="font-size:0.74rem;">TCP Port 22 (SSH Admin Access):</label>
          <select id="fw-ssh" class="sim-select">
            <option value="">-- Choose Rule --</option>
            <option value="allow_all">ALLOW from 0.0.0.0/0 (Open to Bots)</option>
            <option value="vpn_only">ALLOW strictly from Corporate VPN / Bastion IP</option>
          </select>
          <button id="fw-apply" class="neon-btn emerald">Deploy Firewall Policy</button>
        </div>
        <div class="sim-box">
          <h4>2. Firewall Audit Result</h4>
          <div id="fw-out" class="code-view">Configure all 3 ingress ports using Least Privilege, then click Deploy!</div>
        </div>
      </div>
    `;
    document.getElementById("fw-apply").addEventListener("click", () => {
      const r443 = document.getElementById("fw-443").value;
      const rDb = document.getElementById("fw-db").value;
      const rSsh = document.getElementById("fw-ssh").value;
      const out = document.getElementById("fw-out");
      advanceStep(1);
      if (r443 === "allow_all" && rDb === "internal_only" && rSsh === "vpn_only") {
        out.textContent = `🔥 Firewall Hardened ✓\n• 443/tcp → Public HTTPS Open\n• 5432/tcp → Private Subnet Only\n• 22/tcp → Bastion/VPN Only\n\nNext in Tab 2: ${m.challengePrompt}`;
        advanceStep(2, `Firewall locked down! Open Tab 2 for: ${m.challengeMode}`);
      } else {
        out.textContent = "Check all 3 rules: keep HTTPS (443) public, restrict Postgres (5432) to the internal app subnet, and lock SSH (22) to VPN/Bastion only!";
      }
    });
    return;
  }

  // 1. HEADER-HUNT
  if (m.mechanic === "header-hunt") {
    const items = [
      { label: "GET /assets/app.woff2 [200]", raw: "HTTP/1.1 200 OK\nContent-Type: font/woff2\nCache-Control: max-age=86400", target: false },
      { label: "GET /favicon.ico      [204]", raw: "HTTP/1.1 204 No Content\nServer: Static-Edge", target: false }
    ];
    items.splice(slot, 0, {
      label: `GET /api/status-${m.code}   [200]`,
      raw: `HTTP/1.1 200 OK\nX-Audit-${m.code}: ${m.b64Clue}\nContent-Type: application/json`,
      target: true
    });

    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. Find the API Packet Carrying X-Audit-${m.code}</h4>
          <div id="hh-list"></div>
        </div>
        <div class="sim-box">
          <h4>2. Decode &amp; Think Check</h4>
          <div id="hh-raw" class="code-view">Inspect each packet in Panel 1 to locate X-Audit-${m.code}...</div>
          <button id="hh-decode" class="neon-btn" disabled>Decode Base64 Header</button>
          <div id="hh-quiz" style="display:none; margin-top:0.65rem;">
            <p style="font-size:0.78rem; margin-bottom:0.4rem; color:#fde68a;">Quick Think: Why could we decode that Base64 header without any secret key?</p>
            <button class="choice-btn" data-ans="wrong">Because Burp cracked an AES encryption key</button>
            <button class="choice-btn" id="hh-right-ans" data-ans="right">Because Base64 is public transport formatting, NOT encryption</button>
          </div>
          <div id="hh-fb" class="puzzle-feedback" style="display:none;"></div>
        </div>
      </div>
    `;
    const list = document.getElementById("hh-list");
    items.forEach((it, idx) => {
      const r = document.createElement("div");
      r.className = "pkt-row";
      if (it.target) r.id = "demo-step1-target";
      r.textContent = `${idx + 1}. ${it.label}`;
      r.addEventListener("click", () => {
        pane.querySelectorAll(".pkt-row").forEach((el) => el.classList.remove("selected"));
        r.classList.add("selected");
        document.getElementById("hh-raw").textContent = it.raw;
        document.getElementById("hh-decode").disabled = !it.target;
        if (it.target) advanceStep(1, `Found X-Audit-${m.code}! Decode it and answer the reasoning question.`);
      });
      list.appendChild(r);
    });
    document.getElementById("hh-decode").addEventListener("click", () => {
      document.getElementById("hh-raw").textContent += `\n\nDecoded → "${m.shortTitle} :: ${m.plainClue}"`;
      document.getElementById("hh-quiz").style.display = "block";
    });
    pane.querySelectorAll(".choice-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const fb = document.getElementById("hh-fb");
        fb.style.display = "block";
        if (b.dataset.ans === "right") {
          b.classList.add("correct");
          fb.textContent = `Spot on! Now open Tab 2 for Step 3: ${m.challengePrompt}`;
          advanceStep(2, `Step 2 solved! Open Tab 2 to complete: ${m.challengeMode}`);
        } else {
          b.classList.add("wrong");
          fb.textContent = "Think again: Base64 doesn't use keys at all—it's just an alphabet encoding!";
        }
      });
    });
    return;
  }

  // 2. METHOD-COMPOSER (Class #002 -> followed by Burp Repeater in Tab 2, zero curl!)
  if (m.mechanic === "method-composer") {
    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. Compose Structured Mutation Request</h4>
          <p style="font-size:0.78rem; color:#cbd5e1; margin-bottom:0.55rem;">
            Scenario: Submitting private JSON form data for <strong>${m.shortTitle}</strong> so nothing leaks in browser URL history.
          </p>
          <label style="font-size:0.73rem; color:var(--cyan);">Choose HTTP Method:</label>
          <select id="mc-verb" class="sim-select">
            <option value="GET">GET (Fetch resource via URL)</option>
            <option value="HEAD">HEAD (Headers only)</option>
            <option value="POST">POST (Send data inside request body)</option>
            <option value="TRACE">TRACE (Diagnostic echo)</option>
          </select>
          <label style="font-size:0.73rem; color:var(--cyan);">Choose Content-Type Header:</label>
          <select id="mc-ctype" class="sim-select">
            <option value="text/plain">text/plain</option>
            <option value="application/json">application/json</option>
            <option value="image/png">image/png</option>
          </select>
          <button id="mc-test" class="neon-btn">Test Request Logic</button>
        </div>
        <div class="sim-box">
          <h4>2. Server Diagnostic Response</h4>
          <div id="mc-out" class="code-view">Pick the right Method + Content-Type in Panel 1 and test it!</div>
        </div>
      </div>
    `;
    document.getElementById("mc-test").addEventListener("click", () => {
      const verb = document.getElementById("mc-verb").value;
      const ctype = document.getElementById("mc-ctype").value;
      const out = document.getElementById("mc-out");
      if (verb !== "POST") {
        out.textContent = `405 Method Not Allowed!\nWhy: ${verb} does not send a protected mutation body—secrets in URLs get saved in logs and browser history. Which verb sends a request body?`;
        advanceStep(1);
        return;
      }
      if (ctype !== "application/json") {
        out.textContent = `415 Unsupported Media Type!\nGood job picking POST! Now set Content-Type to match structured JSON API data.`;
        advanceStep(1);
        return;
      }
      out.textContent = `200 OK — Clean POST + application/json!\n\nNow switch to Tab 2 (🦊 Burp Suite Repeater) and edit the raw HTTP packet by hand (no curl needed on this class!).`;
      advanceStep(2, `Great thinking! Open Tab 2 (🦊 Burp Suite Repeater) to craft your POST packet!`);
    });
    return;
  }

  // 3. URL-CIPHER-LAB (Class #003 -> followed by Kali grep in Tab 2, zero curl!)
  if (m.mechanic === "url-cipher-lab") {
    const targetWord = `VERIFY_${m.code}`;
    const encodedHex = Array.from(targetWord)
      .map((c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())
      .join("");
    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. Intercepted Percent-Encoded Alert Tag</h4>
          <div class="code-view">Alert-Tag=${encodedHex}</div>
          <button id="uc-helper" class="neon-btn secondary">Open ASCII Hex Lookup Table</button>
          <div id="uc-table" class="code-view" style="display:none; margin-top:0.55rem;">%56='V' %45='E' %52='R' %49='I' %46='F' %59='Y' %5F='_' %30='0'..%39='9'</div>
        </div>
        <div class="sim-box">
          <h4>2. Type the Decoded Alert Tag</h4>
          <input id="uc-ans" class="sim-input" type="text" placeholder="Type decoded tag here..." />
          <button id="uc-check" class="neon-btn emerald">Check Decoded Tag</button>
          <div id="uc-fb" class="puzzle-feedback" style="display:none;"></div>
        </div>
      </div>
    `;
    document.getElementById("uc-helper").addEventListener("click", () => {
      document.getElementById("uc-table").style.display = "block";
      advanceStep(1, "ASCII table opened! Translate the %XX hex bytes into plain text.");
    });
    document.getElementById("uc-check").addEventListener("click", () => {
      const val = document.getElementById("uc-ans").value.trim();
      const fb = document.getElementById("uc-fb");
      fb.style.display = "block";
      if (val === targetWord) {
        fb.textContent = `Exact match (${targetWord})! Now open Tab 2 (Kali Terminal) and search audit_${m.code}.log using grep!`;
        advanceStep(2, `Decoded cleanly! Next in Tab 2: ${m.challengePrompt}`);
      } else {
        fb.textContent = `Not quite '${val}'—use the ASCII Lookup table in Panel 1 to decode every %XX pair!`;
      }
    });
    return;
  }

  // 4. HEADER-DETECTIVE (Class #004 -> followed by Burp Repeater Header Edit, zero curl!)
  if (m.mechanic === "header-detective") {
    const lines = [
      { txt: "Content-Type: application/json; charset=utf-8", bad: false },
      { txt: "X-Content-Type-Options: nosniff", bad: false },
      { txt: "Cache-Control: no-store", bad: false }
    ];
    lines.splice(slot, 0, { txt: `X-Debug-Config-Dump: db_host=internal; env=dev-${m.code}`, bad: true });

    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. Click the Unsafe Response Header</h4>
          <div id="hd-list"></div>
        </div>
        <div class="sim-box">
          <h4>2. Pick the Right Server Fix</h4>
          <div id="hd-fix-box" style="display:none;">
            <button class="choice-btn" data-ok="0">Base64-encode the debug header so users can't read it</button>
            <button class="choice-btn" data-ok="1">Strip internal debug/version headers completely in production</button>
          </div>
          <div id="hd-fb" class="puzzle-feedback">Inspect all 4 headers on the left and click the risky one!</div>
        </div>
      </div>
    `;
    const list = document.getElementById("hd-list");
    lines.forEach((l) => {
      const b = document.createElement("div");
      b.className = "pkt-row";
      b.textContent = l.txt;
      b.addEventListener("click", () => {
        pane.querySelectorAll(".pkt-row").forEach((x) => x.classList.remove("selected"));
        b.classList.add("selected");
        const fb = document.getElementById("hd-fb");
        if (l.bad) {
          document.getElementById("hd-fix-box").style.display = "block";
          fb.textContent = "Good catch! That header leaks internal server configuration. Pick the proper fix above!";
          advanceStep(1);
        } else {
          fb.textContent = `'${l.txt.split(":")[0]}' is a safe defensive header! Keep looking.`;
        }
      });
      list.appendChild(b);
    });
    pane.querySelectorAll(".choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fb = document.getElementById("hd-fb");
        if (btn.dataset.ok === "1") {
          btn.classList.add("correct");
          fb.textContent = `Right on! Now open Tab 2 (🦊 Burp Suite Repeater) for Step 3: ${m.challengePrompt}`;
          advanceStep(2, `Header audit passed! Open Tab 2 (Burp Repeater) to finish Step 3.`);
        } else {
          btn.classList.add("wrong");
          fb.textContent = "Base64 is trivially decoded—never hide debug leaks with Base64!";
        }
      });
    });
    return;
  }

  // 5. KALI-PERM-AUDIT (Class #005 -> followed by typing chmod 600 in Kali Terminal, zero curl!)
  if (m.mechanic === "kali-perm-audit") {
    const files = [
      { row: "-rw-r--r-- 1 www-data www-data  1420 index.html", vuln: false },
      { row: "-rwxr-xr-x 1 root     root     18240 /usr/bin/ssh", vuln: false }
    ];
    files.splice(slot, 0, { row: `-rwxrwxrwx 1 kali     kali      3240 id_rsa_${m.code}.key`, vuln: true });

    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. 'ls -la' Audit — Click the World-Writable Private Key</h4>
          <div id="kp-list"></div>
        </div>
        <div class="sim-box">
          <h4>2. Select Least-Privilege Permission Mode</h4>
          <div id="kp-cmds" style="display:none;">
            <button class="choice-btn" data-cmd="777">Mode 777 (Everyone read/write/execute)</button>
            <button class="choice-btn" data-cmd="644">Mode 644 (Everyone can read private key)</button>
            <button class="choice-btn" data-cmd="600">Mode 600 (Owner read/write only)</button>
          </div>
          <div id="kp-fb" class="puzzle-feedback">Check the permission bits (-rwx...) on the left!</div>
        </div>
      </div>
    `;
    const list = document.getElementById("kp-list");
    files.forEach((f) => {
      const r = document.createElement("div");
      r.className = "pkt-row";
      r.textContent = f.row;
      r.addEventListener("click", () => {
        pane.querySelectorAll(".pkt-row").forEach((x) => x.classList.remove("selected"));
        r.classList.add("selected");
        const fb = document.getElementById("kp-fb");
        if (f.vuln) {
          document.getElementById("kp-cmds").style.display = "block";
          fb.textContent = "Spotted! '-rwxrwxrwx' (777) exposes the private key to every user on the system.";
          advanceStep(1);
        } else {
          fb.textContent = "Those permissions are normal. Check the private .key file!";
        }
      });
      list.appendChild(r);
    });
    pane.querySelectorAll(".choice-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const fb = document.getElementById("kp-fb");
        if (b.dataset.cmd === "600") {
          b.classList.add("correct");
          fb.textContent = `Correct! Now open Tab 2 (Kali Terminal) and type the chmod command by hand on id_rsa_${m.code}.key!`;
          advanceStep(2, `Now open Tab 2 (Kali Terminal) and apply chmod 600 to id_rsa_${m.code}.key!`);
        } else {
          b.classList.add("wrong");
          fb.textContent = "Private keys must never be readable by group or others—pick Mode 600!";
        }
      });
    });
    return;
  }

  // 6. RBAC-MATRIX (Class #006 -> followed by Kali ss socket audit, zero curl!)
  if (m.mechanic === "rbac-matrix") {
    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. Assign Least-Privilege Access to All 3 Routes</h4>
          <label style="font-size:0.74rem;">GET /public/catalog</label>
          <select id="rb-1" class="sim-select">
            <option value="">-- Choose Policy --</option>
            <option value="public">Public (Anyone)</option>
            <option value="user">Authenticated User</option>
            <option value="admin">Admin Role Only</option>
          </select>
          <label style="font-size:0.74rem;">GET /account/my-orders</label>
          <select id="rb-2" class="sim-select">
            <option value="">-- Choose Policy --</option>
            <option value="public">Public (Anyone)</option>
            <option value="user">Authenticated User (Session Owner)</option>
            <option value="admin">Admin Role Only</option>
          </select>
          <label style="font-size:0.74rem;">POST /admin/system-purge-${m.code}</label>
          <select id="rb-3" class="sim-select">
            <option value="">-- Choose Policy --</option>
            <option value="public">Public (Anyone)</option>
            <option value="user">Authenticated User</option>
            <option value="admin">Admin Role Only</option>
          </select>
          <button id="rb-apply" class="neon-btn emerald">Test Firewall Matrix</button>
        </div>
        <div class="sim-box">
          <h4>2. Policy Audit Result</h4>
          <div id="rb-out" class="code-view">Configure all 3 routes accurately!</div>
        </div>
      </div>
    `;
    document.getElementById("rb-apply").addEventListener("click", () => {
      const v1 = document.getElementById("rb-1").value;
      const v2 = document.getElementById("rb-2").value;
      const v3 = document.getElementById("rb-3").value;
      const out = document.getElementById("rb-out");
      advanceStep(1);
      if (v1 === "public" && v2 === "user" && v3 === "admin") {
        out.textContent = `Matrix Verified ✓\n\nNext in Tab 2: ${m.challengePrompt}`;
        advanceStep(2, `Perfect RBAC matrix! Next in Tab 2: ${m.challengeMode}`);
      } else {
        out.textContent = "Check your 3 choices: catalog -> Public, orders -> Authenticated User, purge -> Admin Role Only.";
      }
    });
    return;
  }

  // 7. ENCODING-CONTEXT
  if (m.mechanic === "encoding-context") {
    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. Test Untrusted Input in DOM Preview</h4>
          <input id="ec-in" class="sim-input" type="text" placeholder="Type e.g. <h1>Hello World</h1>" />
          <div id="ec-preview" class="code-view">Type above to see raw vs escaped behavior...</div>
        </div>
        <div class="sim-box">
          <h4>2. Choose the Robust Defense</h4>
          <button class="choice-btn" data-ok="0">Delete the word 'script' once with string.replace('script','')</button>
          <button class="choice-btn" data-ok="1">Use DOM textContent / context-aware HTML entity encoding</button>
          <button class="choice-btn" data-ok="0">Check input length only in browser JavaScript</button>
          <div id="ec-fb" class="puzzle-feedback">Type a test tag in Panel 1, then select the strongest defense!</div>
        </div>
      </div>
    `;
    document.getElementById("ec-in").addEventListener("input", (e) => {
      const esc = e.target.value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      document.getElementById("ec-preview").textContent = `Escaped Safely → ${esc}`;
      advanceStep(1);
    });
    pane.querySelectorAll(".choice-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const fb = document.getElementById("ec-fb");
        if (b.dataset.ok === "1") {
          b.classList.add("correct");
          fb.textContent = `Exactly right! Next in Tab 2: ${m.challengePrompt}`;
          advanceStep(2, `Smart pick! Open Tab 2 for: ${m.challengeMode}`);
        } else {
          b.classList.add("wrong");
          fb.textContent = "Simple word blacklists or client-only checks are easily bypassed!";
        }
      });
    });
    return;
  }

  // 8. COOKIE-ARCHITECT
  if (m.mechanic === "cookie-architect") {
    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. Build a Hardened Login Session Cookie</h4>
          <label class="cookie-check"><input type="checkbox" id="ck-http" /> <span><strong>HttpOnly</strong> (Block JS document.cookie reads)</span></label>
          <label class="cookie-check"><input type="checkbox" id="ck-sec" /> <span><strong>Secure</strong> (HTTPS encrypted transport only)</span></label>
          <label class="cookie-check"><input type="checkbox" id="ck-same" /> <span><strong>SameSite=Lax/Strict</strong> (CSRF protection)</span></label>
          <label class="cookie-check"><input type="checkbox" id="ck-wild" /> <span><strong>Domain=*</strong> (Share session with every website!)</span></label>
          <button id="ck-verify" class="neon-btn emerald">Validate Set-Cookie Header</button>
        </div>
        <div class="sim-box">
          <h4>2. Live Header Preview</h4>
          <div id="ck-out" class="code-view">Toggle the right flags on the left (watch out for unsafe traps!)...</div>
        </div>
      </div>
    `;
    document.getElementById("ck-verify").addEventListener("click", () => {
      const h = document.getElementById("ck-http").checked;
      const s = document.getElementById("ck-sec").checked;
      const sm = document.getElementById("ck-same").checked;
      const w = document.getElementById("ck-wild").checked;
      const out = document.getElementById("ck-out");
      advanceStep(1);
      if (w) {
        out.textContent = "DANGER! Domain=* exposes session cookies across untrusted domains—uncheck that trap!";
        return;
      }
      if (h && s && sm) {
        out.textContent = `Set-Cookie: __Host-sid=random; Path=/; Secure; HttpOnly; SameSite=Strict ✓\n\nNext in Tab 2: ${m.challengePrompt}`;
        advanceStep(2, `Hardened cookie verified! Open Tab 2 for: ${m.challengeMode}`);
      } else {
        out.textContent = "A login session cookie needs ALL THREE protections: HttpOnly, Secure, and SameSite.";
      }
    });
    return;
  }

  // 9. IDOR-CODE-REVIEW
  if (m.mechanic === "idor-code-review") {
    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. Click the Buggy Line Missing Ownership Verification</h4>
          <div class="pkt-row" data-bug="0">1: app.get('/api/invoices/:id', requireLogin, async (req, res) => {</div>
          <div class="pkt-row" data-bug="1">2:   const inv = await db.findInvoiceById(req.params.id);</div>
          <div class="pkt-row" data-bug="0">3:   if (!inv) return res.status(404).json({ error: 'Not found' });</div>
          <div class="pkt-row" data-bug="0">4:   return res.json(inv); });</div>
        </div>
        <div class="sim-box">
          <h4>2. Apply the Server-Side Patch</h4>
          <div id="id-patch" style="display:none;">
            <button class="choice-btn" data-ok="0">Hide the invoice ID inside a Base64 URL parameter</button>
            <button class="choice-btn" data-ok="1">Query with WHERE id = ? AND owner_user_id = req.session.userId</button>
          </div>
          <div id="id-fb" class="puzzle-feedback">Read the 4 lines carefully—why can User A read User B's invoice?</div>
        </div>
      </div>
    `;
    pane.querySelectorAll(".pkt-row").forEach((r) => {
      r.addEventListener("click", () => {
        pane.querySelectorAll(".pkt-row").forEach((x) => x.classList.remove("selected"));
        r.classList.add("selected");
        const fb = document.getElementById("id-fb");
        if (r.dataset.bug === "1") {
          document.getElementById("id-patch").style.display = "block";
          fb.textContent = "Nailed it! Line 2 fetches any invoice by req.params.id without checking req.session.userId!";
          advanceStep(1);
        } else {
          fb.textContent = "Look at where the database fetches the invoice record!";
        }
      });
    });
    pane.querySelectorAll(".choice-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const fb = document.getElementById("id-fb");
        if (b.dataset.ok === "1") {
          b.classList.add("correct");
          fb.textContent = `Patched cleanly! Next in Tab 2: ${m.challengePrompt}`;
          advanceStep(2, `IDOR patched! Open Tab 2 for: ${m.challengeMode}`);
        } else {
          b.classList.add("wrong");
          fb.textContent = "Base64 is security-by-obscurity—enforce ownership in the server query!";
        }
      });
    });
    return;
  }

  // 10. SQL-PARAM-LAB
  if (m.mechanic === "sql-param-lab") {
    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. Audit Vulnerable Query Handler</h4>
          <div class="code-view">const sql = "SELECT * FROM accounts WHERE email = '" + req.body.email + "'";</div>
          <p style="font-size:0.77rem; color:#cbd5e1;">Pick the ONLY sound parameterized replacement on the right.</p>
        </div>
        <div class="sim-box">
          <h4>2. Select True Parameterization</h4>
          <button class="choice-btn" data-ok="0">req.body.email.replace("OR", "") then concatenate</button>
          <button class="choice-btn" data-ok="1">db.execute("SELECT * FROM accounts WHERE email = ?", [req.body.email])</button>
          <button class="choice-btn" data-ok="0">Validate email with HTML &lt;input type="email"&gt; only</button>
          <div id="sq-fb" class="puzzle-feedback">Compare all 3 options carefully!</div>
        </div>
      </div>
    `;
    pane.querySelectorAll(".choice-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const fb = document.getElementById("sq-fb");
        advanceStep(1);
        if (b.dataset.ok === "1") {
          b.classList.add("correct");
          fb.textContent = `100% right! Next in Tab 2: ${m.challengePrompt}`;
          advanceStep(2, `Query hardened! Open Tab 2 for: ${m.challengeMode}`);
        } else {
          b.classList.add("wrong");
          fb.textContent = "Keyword replace() and HTML attributes are easily bypassed—use '?' parameter binding!";
        }
      });
    });
    return;
  }

  // 11. JWT-CLAIM-AUDITOR
  if (m.mechanic === "jwt-claim-auditor") {
    pane.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <h4>1. Decoded Incoming Token</h4>
          <div class="code-view">Header:  { "alg": "none", "typ": "JWT" }\nPayload: { "sub": "trainee", "role": "admin" }\nSignature: (empty)</div>
        </div>
        <div class="sim-box">
          <h4>2. Diagnose &amp; Pin Gateway Policy</h4>
          <button class="choice-btn" data-ok="0">Trust the token because 'sub' is non-empty</button>
          <button class="choice-btn" data-ok="1">Reject 'alg: none' and hard-pin RS256/HS256 signature verification</button>
          <button class="choice-btn" data-ok="0">Compress the token with gzip</button>
          <div id="jw-fb" class="puzzle-feedback">Look closely at Header and Signature on the left!</div>
        </div>
      </div>
    `;
    pane.querySelectorAll(".choice-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const fb = document.getElementById("jw-fb");
        advanceStep(1);
        if (b.dataset.ok === "1") {
          b.classList.add("correct");
          fb.textContent = `Sharp catch! Next in Tab 2: ${m.challengePrompt}`;
          advanceStep(2, `JWT gateway locked! Open Tab 2 for: ${m.challengeMode}`);
        } else {
          b.classList.add("wrong");
          fb.textContent = "With 'alg: none' and an empty signature, anyone could forge that JSON!";
        }
      });
    });
    return;
  }

  // 12. CORS-CSP-HARDENER
  pane.innerHTML = `
    <div class="sim-grid">
      <div class="sim-box">
        <h4>1. Risky API CORS Configuration</h4>
        <div class="code-view">Access-Control-Allow-Origin: [Reflect Any Origin]\nAccess-Control-Allow-Credentials: true</div>
      </div>
      <div class="sim-box">
        <h4>2. Choose the Safe Production Policy</h4>
        <button class="choice-btn" data-ok="0">Reflect whatever Origin header the browser sends</button>
        <button class="choice-btn" data-ok="1">Validate Origin against a strict exact-match trusted domain allowlist</button>
        <button class="choice-btn" data-ok="0">Check if Origin contains the substring 'kratius'</button>
        <div id="co-fb" class="puzzle-feedback">What happens if evil-kratius.com sends a credentialed fetch?</div>
      </div>
    </div>
  `;
  pane.querySelectorAll(".choice-btn").forEach((b) => {
    b.addEventListener("click", () => {
      const fb = document.getElementById("co-fb");
      advanceStep(1);
      if (b.dataset.ok === "1") {
        b.classList.add("correct");
        fb.textContent = `Spot on! Next in Tab 2: ${m.challengePrompt}`;
        advanceStep(2, `CORS policy hardened! Open Tab 2 for: ${m.challengeMode}`);
      } else {
        b.classList.add("wrong");
        fb.textContent = "Reflecting arbitrary origins or loose substrings lets untrusted sites read authenticated responses!";
      }
    });
  });
}

/* =========================================================================
   TAB 2: KALI CLI (TYPE-BY-HAND) & BURP SUITE REPEATER
   ========================================================================= */
function writeTerm(line) {
  const out = document.getElementById("term-output");
  const d = document.createElement("div");
  d.className = "term-line no-copy";
  d.textContent = line;
  out.appendChild(d);
  out.scrollTop = out.scrollHeight;
}

async function submitKaliCommand(cmd) {
  const m = getMission();
  const low = cmd.toLowerCase();

  if (low === "ls" || low === "ls -la") {
    writeTerm(`-rw-r--r-- 1 kali kali  842 audit_${m.code}.log`);
    writeTerm(`-rwxrwxrwx 1 kali kali 3240 id_rsa_${m.code}.key`);
    return null;
  }
  if (low === "pwd") {
    writeTerm("/home/kali/kratius-workspace");
    return null;
  }
  if (low === "whoami") {
    writeTerm("kali");
    return null;
  }
  if (low === "clear") {
    document.getElementById("term-output").innerHTML = "";
    return null;
  }
  if (low === "hint" || low === "help") {
    await requestPaidHint();
    return null;
  }

  let data;
  if (isStaticHosted) {
    const sdb = loadStaticDb();
    const curSteps = sdb.steps[String(m.num)] || 0;
    if (curSteps < 2 && m.num !== 1) {
      data = { ok: false, output: `[HOLD ON] Solve the Tab 1 Thinking Puzzle for Class #${m.code} first (Steps 1 & 2)!` };
    } else {
      const spec = staticHandsOnSpec(m.num);
      sdb.lastLaptopSignal = { source: "Kali CLI", classNum: m.num, method: cmd.split(" ")[0], timestamp: Date.now() };
      if (spec.validateCli(cmd)) {
        sdb.steps[String(m.num)] = 3;
        saveStaticDb(sdb);
        const flag = await computeRuntimeFlag(m.num, sdb.salt, sdb.unlockedMax);
        let simOut = `HTTP/1.1 200 OK\nX-Kratius-Class: ${m.code}\nX-Kratius-Flag: ${flag}`;
        if (spec.mode === "KALI_CLI_DECODE_GREP") simOut = `audit_${m.code}.log:42:[ALERT] VERIFY_${m.code} matched -> Receipt: ${flag}`;
        else if (spec.mode === "KALI_CLI_CHMOD") simOut = `mode of 'id_rsa_${m.code}.key' changed to 0600 (rw-------)\n[HARDENED] Verification Flag: ${flag}`;
        else if (spec.mode === "KALI_CLI_SOCKETS") simOut = `tcp  LISTEN  0  128  127.0.0.1:8090  node\n[SOCKET AUDIT OK] Verification Flag: ${flag}`;
        data = { ok: true, output: simOut, flag };
      } else {
        saveStaticDb(sdb);
        data = { ok: false, output: `[CHECK SYNTAX] '${cmd}' didn't match Class #${m.code}'s required Linux task. Read Step 3 carefully!` };
      }
    }
  } else {
    const res = await fetch("/api/hands-on", {
      method: "POST",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ classNum: m.num, command: cmd })
    });
    data = await res.json();
  }
  writeTerm(data.output || "");
  await apiGetState();
  renderHUDHeader();
  renderMissionNav();
  return data.flag || null;
}

document.getElementById("term-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const inp = document.getElementById("term-input");
  const raw = inp.value.trim();
  if (!raw) return;
  inp.value = "";
  writeTerm(`kali@wsl:~$ ${raw}`);
  await submitKaliCommand(raw);
});

document.getElementById("burp-send-btn").addEventListener("click", async () => {
  const m = getMission();
  const rawPacket = document.getElementById("burp-raw-input").value;
  let data;
  if (isStaticHosted) {
    const sdb = loadStaticDb();
    if ((sdb.steps[String(m.num)] || 0) < 2 && m.num !== 1) {
      data = { ok: false, output: `[HOLD ON] Complete Tab 1 Thinking Puzzle Steps 1 & 2 first!` };
    } else {
      const spec = staticHandsOnSpec(m.num);
      const check = spec.validateBurp(rawPacket);
      sdb.lastLaptopSignal = { source: "Burp Repeater", classNum: m.num, method: (rawPacket.split(" ")[0] || "RAW"), timestamp: Date.now() };
      if (check.ok) {
        sdb.steps[String(m.num)] = 3;
        saveStaticDb(sdb);
        const flag = await computeRuntimeFlag(m.num, sdb.salt, sdb.unlockedMax);
        data = { ok: true, flag, output: `HTTP/1.1 200 OK\nContent-Type: application/json\nX-Kratius-Class: ${m.code}\nX-Kratius-Flag: ${flag}\n\n{"status":"REPEATER_VERIFIED"}` };
      } else {
        saveStaticDb(sdb);
        let diag = `HTTP/1.1 400 Bad Request\n\nMissing header 'X-Audit-Class: ${m.code}'!`;
        if (spec.mode === "BURP_REPEATER_POST") {
          if (!check.hasPost) diag = `HTTP/1.1 405 Method Not Allowed\n\nChange line 1 from GET to POST!`;
          else if (!check.hasJsonHdr) diag = "HTTP/1.1 415 Unsupported Media Type\n\nAdd header: Content-Type: application/json";
          else diag = 'HTTP/1.1 400 Bad Request\n\nLeave a blank line after headers, then include valid JSON body like {"verify":true}';
        }
        data = { ok: false, output: diag };
      }
    }
  } else {
    const res = await fetch("/api/hands-on", {
      method: "POST",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ classNum: m.num, rawPacket })
    });
    data = await res.json();
  }
  document.getElementById("burp-raw-output").textContent = data.output || "";
  await apiGetState();
  renderHUDHeader();
  renderMissionNav();
});

/* EXPLAIN CLASS BUTTON (Plays crisp Ava Neural HD briefing for this class's mechanic!) */
document.getElementById("speak-guide-btn").addEventListener("click", () => {
  const m = getMission();
  const audioMap = {
    "phishing-spotter": "mech_header-detective",
    "packet-inspector": "mech_header-hunt",
    "firewall-builder": "mech_rbac-matrix"
  };
  const clipKey = audioMap[m.mechanic] || `mech_${m.mechanic}`;
  playNeuralClip(
    clipKey,
    `Class #${m.code} (${MECHANIC_LABELS[m.mechanic]}): Solve the Tab 1 puzzle first, then switch to Tab 2 for ${m.challengeMode}!`,
    true
  );
});

/* HUMAN-LIKE CURSOR WALKTHROUGH (Auto-scrolls target into center view + glowing highlight ring!) */
const wait = (ms) => new Promise((res) => setTimeout(res, ms));

async function moveHumanCursorTo(el) {
  if (!el) return;
  try {
    el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
  } catch (_) {}
  await wait(550);
  document.querySelectorAll(".demo-focus-ring").forEach((n) => n.classList.remove("demo-focus-ring"));
  el.classList.add("demo-focus-ring");
  const cursor = document.getElementById("virtual-cursor");
  const rect = el.getBoundingClientRect();
  cursor.classList.add("visible");
  cursor.style.left = `${Math.max(20, Math.min(window.innerWidth - 36, Math.round(rect.left + Math.min(rect.width * 0.45, 110))))}px`;
  cursor.style.top = `${Math.max(20, Math.min(window.innerHeight - 36, Math.round(rect.top + rect.height * 0.52)))}px`;
  await wait(1550);
}

async function humanClick(el) {
  if (!el) return;
  await moveHumanCursorTo(el);
  const ripple = document.getElementById("cursor-ripple");
  ripple.classList.remove("click-pop");
  void ripple.offsetWidth;
  ripple.classList.add("click-pop");
  await wait(420);
  el.click();
  await wait(900);
}

async function humanTypeInto(inputEl, text, delay = 105) {
  if (!inputEl) return;
  await moveHumanCursorTo(inputEl);
  inputEl.focus();
  inputEl.value = "";
  for (const ch of text) {
    inputEl.value += ch;
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    await wait(delay);
  }
  await wait(650);
}

async function runHumanGuidedAssist(isClassOneFullDemo = false) {
  if (demoRunning) return;
  demoRunning = true;
  hideAssistOffer();

  const cursor = document.getElementById("virtual-cursor");
  cursor.style.left = "50vw";
  cursor.style.top = "50vh";
  cursor.classList.add("visible");

  try {
    const m = getMission();
    activateStageTab("sim");
    renderSimulator();

    if (isClassOneFullDemo && m.num === 1) {
      await playNeuralClip("demo_1", NEURAL_CLIP_TEXT.demo_1, true);
      await wait(650);

      await playNeuralClip("demo_2", NEURAL_CLIP_TEXT.demo_2, true);
      await wait(550);
      await humanClick(document.getElementById("demo-step1-target"));
      await wait(750);
      await humanClick(document.getElementById("hh-decode"));
      await wait(700);

      await playNeuralClip("demo_3", NEURAL_CLIP_TEXT.demo_3, true);
      await wait(550);
      await humanClick(document.getElementById("hh-right-ans"));
      await wait(750);

      await playNeuralClip("demo_4", NEURAL_CLIP_TEXT.demo_4, true);
      await wait(550);
      await humanClick(document.getElementById("tab-btn-terminal"));
      const cmdStr = `curl -I ${window.location.origin}/api/challenge/1`;
      await humanTypeInto(document.getElementById("term-input"), cmdStr, 105);
      document.getElementById("term-input").value = "";
      writeTerm(`kali@wsl:~$ ${cmdStr}`);
      const liveFlag = await submitKaliCommand(cmdStr);
      await wait(850);

      if (liveFlag) {
        await playNeuralClip("demo_5", NEURAL_CLIP_TEXT.demo_5, true);
        await wait(550);
        await humanTypeInto(document.getElementById("flag-input"), liveFlag, 105);
        await humanClick(document.getElementById("verify-flag-btn"));
      }
    } else {
      await playNeuralClip(
        "assist_guide",
        `Focus on the ${MECHANIC_LABELS[m.mechanic]} check in Tab 1 first, then switch to Tab 2 for ${m.challengeMode}!`,
        true
      );
      const firstControl = document.querySelector("#tab-sim .pkt-row, #tab-sim .sim-select, #tab-sim .sim-input, #tab-sim .choice-btn");
      if (firstControl) await moveHumanCursorTo(firstControl);
    }
  } finally {
    cursor.classList.remove("visible");
    document.querySelectorAll(".demo-focus-ring").forEach((n) => n.classList.remove("demo-focus-ring"));
    demoRunning = false;
    document.getElementById("subtitle-bar").classList.remove("active-demo");
  }
}

document.getElementById("auto-demo-btn").addEventListener("click", () => runHumanGuidedAssist(true));

/* CELEBRATION MODAL */
function triggerCelebration(mission, newlyEarnedCert = null) {
  const pack = CELEBRATIONS[(mission.num - 1) % CELEBRATIONS.length];
  const stage = document.getElementById("dancing-stage");
  stage.innerHTML = "";
  pack.emojis.forEach((em, i) => {
    const span = document.createElement("span");
    span.className = `dancer dance-${i % 5}`;
    span.textContent = em;
    stage.appendChild(span);
  });

  const nextNum = Math.min(500, mission.num + 1);
  const nextCode = String(nextNum).padStart(3, "0");
  const nextM = getMissionByNum(nextNum);

  const guestNeedsAccount = !isLoggedIn() && mission.num === 1;
  document.getElementById("celeb-headline").textContent = `CLASS #${mission.code} SOLVED!`;
  document.getElementById("celeb-praise").textContent = guestNeedsAccount
    ? `${pack.praise} Create your free account now to save your ${serverState.xp} XP and unlock Classes #002–#500!`
    : `${pack.praise} Next up: Class #${nextCode} switches to ${MECHANIC_LABELS[nextM.mechanic]} + ${nextM.challengeMode}!`;

  const nextBtn = document.getElementById("next-class-btn");
  nextBtn.textContent = guestNeedsAccount
    ? `🔐 Create Free Account & Start Class #002 →`
    : mission.num < 500
    ? `🚀 Start Class #${nextCode} (${nextM.toolKind === "burp" ? "🦊 Burp Repeater" : "💻 Kali CLI"}) →`
    : `👑 Completed All 500 Classes!`;

  const celebCertBtn = document.getElementById("celeb-download-cert-btn");
  if (celebCertBtn) {
    if (newlyEarnedCert) {
      celebCertBtn.style.display = "block";
      celebCertBtn.textContent = `🎓 ${newlyEarnedCert.milestone}-Class Certificate Unlocked! Save PNG to Phone 📥`;
      celebCertBtn.onclick = () => downloadCertificatePng(newlyEarnedCert);
    } else {
      celebCertBtn.style.display = "none";
    }
  }

  const modal = document.getElementById("celebration-modal");
  modal.classList.add("show");
  const winClipIdx = ((mission.num - 1) % 8) + 1;
  playNeuralClip(`win_${winClipIdx}`, pack.praise);

  nextBtn.onclick = async () => {
    modal.classList.remove("show");
    if (guestNeedsAccount) {
      openAuthModal(
        "signup",
        `🎉 Your ${serverState.xp} XP & Class #001 solve are ready to carry over! Create your free account (or Log In) to unlock Class #002!`
      );
      return;
    }
    if (mission.num < 500) await selectMission(mission.num + 1, true);
  };
}

/* AI CHAT & HINT ROUTER (Smart Technical Q&A + Paid Hint Economy) */
const TECH_QA_MATCHERS = [
  [/curl\s+-i\b|what is curl|header probe/i, "curl -I sends an HTTP HEAD request—it fetches ONLY the server's response headers (like status codes, security policies, and custom headers) without downloading the full page body."],
  [/x-powered-by|debug header|version leak/i, "Headers like X-Powered-By or X-Debug-Config-Dump advertise exact backend versions or settings to attackers. Production servers strip them completely."],
  [/post\s+vs\s+get|get\s+vs\s+post|\b405\b|method not allowed/i, "GET fetches data via URL parameters (which leak into browser history and proxy logs), while POST sends structured data (like JSON) inside the request body. Sending GET to a POST-only route returns 405 Method Not Allowed."],
  [/base64/i, "Base64 translates binary or text into a public 64-character alphabet for safe transport. It uses NO secret key, so anyone can decode it instantly—never use Base64 instead of encryption!"],
  [/chmod|permission|\b600\b|\b777\b/i, "In Linux, chmod 600 (-rw-------) locks a private key so ONLY the owner can read or write it. Mode 777 (-rwxrwxrwx) dangerously lets every local account read and modify the file."],
  [/\bgrep\b/i, "grep searches text and log files line-by-line for matching patterns (for example: grep \"VERIFY_003\" audit_003.log) so analysts can pinpoint alerts across huge logs."],
  [/\bss\b|tulnp|socket|listening port/i, "ss -tulnp lists active TCP (-t) and UDP (-u) listening (-l) sockets with numeric ports (-n) and process names (-p) so defenders can spot unexpected open services."],
  [/httponly|samesite|cookie/i, "HttpOnly blocks JavaScript (document.cookie) from stealing session cookies during XSS; Secure restricts cookies to HTTPS; SameSite blocks cross-site CSRF requests."],
  [/idor|bola|ownership/i, "IDOR (Broken Object-Level Authorization) happens when an API fetches a record by ID (like /invoices/102) without checking that the logged-in session user actually owns record 102."],
  [/sql|prepared|parameter/i, "Prepared statements ('?') compile the SQL command structure first and bind user input strictly as non-executable literal values, stopping SQL injection completely."],
  [/jwt|alg.*none|bearer/i, "JWTs have 3 parts: Header.Payload.Signature. Gateways must reject 'alg: none' and verify cryptographic signatures (RS256/HS256) and expiration ('exp') on every request."],
  [/cors|origin/i, "CORS controls which external domains may read browser responses. Never reflect arbitrary Origin headers alongside Access-Control-Allow-Credentials: true—use an exact domain allowlist!"],
  [/xss|textcontent|innerhtml|escape|encoding/i, "XSS occurs when untrusted input is rendered as active HTML/JS. Using element.textContent and context-aware HTML entity encoding (&lt; &gt;) neutralizes markup safely."]
];

async function handleMentorQuery(query) {
  const q = query.toLowerCase();
  const m = getMission();
  const step = getStepFor(m.num);

  if (q === "hint" || /\b(give me a hint|use hint|syntax hint|show answer|solve for me)\b/i.test(q)) {
    await requestPaidHint();
    return;
  }
  if (q === "next" || q.includes("goal") || q === "what do i do") {
    pushAIMessage(getStepSummaryText(m, step, isSolved(m.num)), "ai");
    return;
  }
  if (q === "why" || q.includes("why does this work")) {
    pushAIMessage(
      `Why this matters: "${m.shortTitle}" combines ${MECHANIC_LABELS[m.mechanic]} with ${m.challengeMode} so you practice varied real-world defensive tools instead of memorizing one command.`,
      "ai"
    );
    return;
  }
  if (q === "burp" || q.includes("tool tip") || q.includes("how do i use burp")) {
    pushAIMessage(
      m.toolKind === "burp"
        ? `Class #${m.code} uses 🦊 Burp Suite Repeater in Tab 2 (no curl needed!)—edit the raw HTTP packet by hand and click Send.`
        : `Class #${m.code} uses 💻 Kali CLI in Tab 2—type the required Linux command by hand (paste is disabled!).`,
      "ai"
    );
    return;
  }

  for (const [pattern, explanation] of TECH_QA_MATCHERS) {
    if (pattern.test(q)) {
      pushAIMessage(`🧠 ${explanation}`, "ai");
      return;
    }
  }

  // Also search the built-in 20-term Cyber Glossary!
  if (typeof CYBER_GLOSSARY !== "undefined") {
    const gHit = CYBER_GLOSSARY.find(([term]) =>
      term.toLowerCase().split(/[^a-z0-9]+/).some((word) => word.length >= 3 && q.includes(word))
    );
    if (gHit) {
      pushAIMessage(`📖 ${gHit[0]}: ${gHit[1]}`, "ai");
      return;
    }
  }

  pushAIMessage(`On Class #${m.code} (${MECHANIC_LABELS[m.mechanic]}): ${getStepSummaryText(m, step, isSolved(m.num))} (Ask me about any security concept like curl, POST, Base64, chmod, IDOR, JWT, or CORS—or click 'Use Hint' for -20 XP!)`, "ai");
}

document.querySelectorAll(".prompt-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    pushAIMessage(chip.textContent, "user");
    setTimeout(() => handleMentorQuery(chip.dataset.ask), 160);
  });
});

document.getElementById("ai-chat-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const inp = document.getElementById("ai-chat-input");
  const text = inp.value.trim();
  if (!text) return;
  inp.value = "";
  pushAIMessage(text, "user");
  setTimeout(() => handleMentorQuery(text), 180);
});

/* UI CONTROLS & FLAG VERIFICATION */
document.querySelectorAll(".tier-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tier-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    uiFilter.tier = btn.dataset.tier;
    renderMissionNav();
  });
});

document.getElementById("track-select").addEventListener("change", (e) => {
  uiFilter.track = e.target.value;
  uiFilter.tier = "all";
  document.querySelectorAll(".tier-btn").forEach((b) => b.classList.toggle("active", b.dataset.tier === "all"));
  renderMissionNav();
});

document.getElementById("search-input").addEventListener("input", (e) => {
  uiFilter.search = e.target.value;
  renderMissionNav();
});

document.querySelectorAll(".stage-tab").forEach((tab) => {
  tab.addEventListener("click", () => activateStageTab(tab.dataset.tab));
});

document.getElementById("voice-toggle").addEventListener("click", () => {
  voiceOn = !voiceOn;
  document.getElementById("voice-toggle").textContent = voiceOn ? "🔊" : "🔇";
  if (!voiceOn) stopNeuralAudio();
});

document.getElementById("flag-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const m = getMission();
  const flag = document.getElementById("flag-input").value.trim();
  if (!flag) return;

  let result;
  if (isStaticHosted) {
    const sdb = loadStaticDb();
    if ((sdb.steps[String(m.num)] || 0) < 3 && !sdb.solved[String(m.num)]) {
      result = { ok: false, reason: "Complete both Tab 1 Thinking Puzzle and Tab 2 Hands-On task first!" };
    } else {
      const expected = await computeRuntimeFlag(m.num, sdb.salt, sdb.unlockedMax);
      if (flag === expected) {
        if (!sdb.solved[String(m.num)]) {
          sdb.solved[String(m.num)] = true;
          sdb.steps[String(m.num)] = 3;
          sdb.xp += 60;
          if (m.num >= sdb.unlockedMax && sdb.unlockedMax < 500) sdb.unlockedMax = m.num + 1;
        }
        saveStaticDb(sdb);
        result = { ok: true };
      } else {
        const misses = (sdb.wrongAttempts[String(m.num)] || 0) + 1;
        sdb.wrongAttempts[String(m.num)] = misses;
        saveStaticDb(sdb);
        result = { ok: false, wrongAttempts: misses, reason: `Flag mismatch for Class #${m.code}! Complete Tab 2 cleanly to generate this class's live flag.` };
      }
    }
  } else {
    const res = await fetch("/api/verify-flag", {
      method: "POST",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ classNum: m.num, flag })
    });
    result = await res.json();
  }
  await apiGetState();

  if (result.ok) {
    playUiChime("win");
    document.getElementById("flag-input").value = "";
    hideAssistOffer();
    renderHUDHeader();
    renderMissionNav();
    pushAIMessage(`🎉 +60 XP — CLASS #${m.code} SOLVED!`, "event");
    const newCert = checkAndAwardMilestoneCertificate();
    reportAdminEvent("class_solved", { classCode: m.code, classTitle: m.shortTitle });
    triggerCelebration(m, newCert);
  } else {
    pushAIMessage(result.reason || "Check your method and try again!", "warn");
    if ((result.wrongAttempts || 0) >= 2 && getSolvedCount() >= 3 && serverState.xp > 0) {
      maybeOfferSmartAssist();
    }
  }
});

document.getElementById("config-flag-btn").addEventListener("click", async () => {
  if (isStaticHosted) {
    openProfileModal();
    return;
  }
  const pin = window.prompt("Instructor Protected Panel — Enter Server Instructor PIN:");
  if (!pin) return;
  const choice = window.prompt("Type 'UNLOCK_ALL' to toggle preview of all 300 classes, or enter a custom flag:", "UNLOCK_ALL");
  if (!choice) return;

  const payload =
    choice.trim() === "UNLOCK_ALL"
      ? { pin, action: "toggle_unlock_all" }
      : { pin, action: "set_flag", classNum: getMission().num, customFlag: choice.trim() };

  const res = await fetch("/api/instructor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) return alert("Invalid Instructor PIN.");
  await apiGetState();
  renderHUDHeader();
  renderMissionNav();
});

document.getElementById("reset-btn").addEventListener("click", async () => {
  if (window.confirm("Reset current profile's 300-class progress back to Class #001?")) {
    localStorage.removeItem(CHECKPOINT_KEY);
    localStorage.removeItem(getActiveDbStorageKey());
    if (!isStaticHosted) {
      await fetch("/api/reset", { method: "POST", headers: getAuthHeaders() });
    }
    declinedAssistForClass = {};
    document.getElementById("ai-feed").innerHTML = "";
    await boot();
  }
});

/* =========================================================================
   NEW FEATURES: ALL-DEVICE MOBILE NAV, TOOLKIT, SKILLS, NOTES, DRILL & PWA
   ========================================================================= */
const NOTES_KEY = "kratius_analyst_notes_v6";
const THEME_KEY = "kratius_theme_v6";
const STREAK_KEY = "kratius_streak_v6";

// 1. Subtle WebAudio Chimes (Zero external dependency)
function playUiChime(kind = "step") {
  if (!voiceOn) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes = kind === "win" ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, ctx.currentTime + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.09 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.09);
      osc.stop(ctx.currentTime + idx * 0.09 + 0.24);
    });
  } catch (_) {}
}

// 2. Cross-Platform Mobile Bottom Navigation (Fail-Safe body class toggle)
function setMobileScreen(target) {
  document.body.classList.remove("mob-show-classes", "mob-show-mentor");
  document.querySelectorAll(".mob-nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.mob === target));

  if (target === "classes") {
    document.body.classList.add("mob-show-classes");
  } else if (target === "mentor") {
    document.body.classList.add("mob-show-mentor");
    const dot = document.getElementById("mentor-unread-dot");
    if (dot) dot.style.display = "none";
  } else {
    if (target === "toolkit") activateStageTab("toolkit");
    else if (target === "arena") activateStageTab("arena");
    else if (target === "skills") {
      renderSkillsAndBadges();
      activateStageTab("skills");
    } else if (target === "workbench") {
      const activePane = document.querySelector(".stage-pane.active");
      if (!activePane || (activePane.id !== "tab-sim" && activePane.id !== "tab-terminal")) {
        activateStageTab("sim");
      }
    }
  }
}

document.querySelectorAll(".mob-nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => setMobileScreen(btn.dataset.mob));
});

// 3. Touch Single-Symbol Keys for Mobile Terminal Typing (Still 100% Type-By-Hand!)
document.querySelectorAll(".sym-key").forEach((btn) => {
  btn.addEventListener("click", () => {
    const inp = document.getElementById("term-input");
    if (!inp) return;
    const start = inp.selectionStart ?? inp.value.length;
    const end = inp.selectionEnd ?? inp.value.length;
    const ch = btn.dataset.ch;
    inp.value = inp.value.slice(0, start) + ch + inp.value.slice(end);
    inp.focus();
    inp.setSelectionRange(start + 1, start + 1);
  });
});

// 4. Theme Switcher (Cyber Midnight vs High-Contrast Daylight)
function syncThemeButtons(isLight) {
  const icon = isLight ? "☀️" : "🌙";
  const b1 = document.getElementById("theme-toggle-btn");
  const b2 = document.getElementById("mob-theme-mini-btn");
  if (b1) b1.textContent = icon;
  if (b2) b2.textContent = icon;
}
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || "dark";
  const isLight = saved === "light";
  document.body.classList.toggle("theme-light", isLight);
  syncThemeButtons(isLight);
}
function toggleThemeMode() {
  const isLight = document.body.classList.toggle("theme-light");
  localStorage.setItem(THEME_KEY, isLight ? "light" : "dark");
  syncThemeButtons(isLight);
}
onEl("theme-toggle-btn", "click", toggleThemeMode);
onEl("mob-theme-mini-btn", "click", toggleThemeMode);
onEl("mob-auth-mini-btn", "click", () => {
  if (isLoggedIn()) openProfileModal();
  else openAuthModal("signup");
});

// 4b. Organized Toolkit Sub-Navigation, Sample Chips, Copy Output & chmod Presets
document.querySelectorAll(".tk-sub-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.tk;
    document.querySelectorAll(".tk-sub-btn").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".tk-subpane").forEach((p) => p.classList.toggle("active", p.id === `tk-pane-${key}`));
  });
});

document.querySelectorAll(".tk-sample").forEach((chip) => {
  chip.addEventListener("click", () => {
    const inp = document.getElementById("tk-input");
    if (inp) inp.value = chip.dataset.val;
  });
});

onEl("tk-clear-btn", "click", () => {
  const inp = document.getElementById("tk-input");
  const out = document.getElementById("tk-output");
  if (inp) inp.value = "";
  if (out) out.textContent = "Cleared! Enter text or pick a sample above.";
});

onEl("tk-copy-out-btn", "click", async () => {
  const out = document.getElementById("tk-output");
  if (!out || !out.textContent.trim()) return;
  try {
    await navigator.clipboard.writeText(out.textContent);
    const btn = document.getElementById("tk-copy-out-btn");
    if (btn) {
      btn.textContent = "✓ Copied!";
      setTimeout(() => (btn.textContent = "📋 Copy Output"), 1400);
    }
  } catch (_) {}
});

document.querySelectorAll(".chmod-preset").forEach((chip) => {
  chip.addEventListener("click", () => {
    const digits = chip.dataset.mode.split("").map(Number);
    document.querySelectorAll(".chmod-cb").forEach((cb) => {
      const who = Number(cb.dataset.who);
      const val = Number(cb.dataset.val);
      cb.checked = Boolean(digits[who] & val);
    });
    updateChmodCalc();
  });
});

// 5. Daily Study Streak Counter
function updateDailyStreak() {
  const today = new Date().toISOString().slice(0, 10);
  let st = { days: 1, last: today };
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.last === today) {
        st = parsed;
      } else {
        const prevDate = new Date(parsed.last + "T00:00:00Z");
        const curDate = new Date(today + "T00:00:00Z");
        const diffDays = Math.round((curDate - prevDate) / 86400000);
        st = { days: diffDays === 1 ? (parsed.days || 1) + 1 : 1, last: today };
      }
    }
  } catch (_) {}
  localStorage.setItem(STREAK_KEY, JSON.stringify(st));
  const badge = document.getElementById("streak-badge");
  if (badge) badge.textContent = `🔥 ${st.days}d`;
}

// 6. Built-In Cyber Analyst Toolkit (Multi-Converter + chmod Calculator)
document.querySelectorAll(".tk-op").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const raw = document.getElementById("tk-input").value.trim();
    const out = document.getElementById("tk-output");
    const op = btn.dataset.op;
    if (!raw) {
      out.textContent = "Enter a string above first!";
      return;
    }
    try {
      if (op === "b64dec") out.textContent = decodeURIComponent(escape(atob(raw)));
      else if (op === "b64enc") out.textContent = btoa(unescape(encodeURIComponent(raw)));
      else if (op === "urldec") out.textContent = decodeURIComponent(raw);
      else if (op === "urlenc") {
        const std = encodeURIComponent(raw);
        const fullHex = Array.from(raw).map((c) => "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")).join("");
        out.textContent = `Standard URL Encoded: ${std}\nFull %XX Hex Bytes:   ${fullHex}`;
      }
      else if (op === "hexdec") {
        const clean = raw.replace(/[^0-9a-fA-F]/g, "");
        let str = "";
        for (let i = 0; i < clean.length; i += 2) str += String.fromCharCode(parseInt(clean.substr(i, 2), 16));
        out.textContent = str;
      } else if (op === "hexenc") {
        out.textContent = Array.from(raw).map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join(" ");
      } else if (op === "jwt") {
        const parts = raw.split(".");
        if (parts.length < 2) throw new Error("Not a 3-part JWT (header.payload.sig)");
        const decPart = (s) => JSON.stringify(JSON.parse(atob(s.replace(/-/g, "+").replace(/_/g, "/"))), null, 2);
        out.textContent = `Header:\n${decPart(parts[0])}\n\nPayload:\n${decPart(parts[1])}\n\nSignature: ${parts[2] || "(none — UNSAFE!)"}`;
      } else if (op === "sha256") {
        const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
        out.textContent = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
      }
    } catch (err) {
      out.textContent = `Conversion Error: ${err.message}`;
    }
  });
});

function updateChmodCalc() {
  const sums = [0, 0, 0];
  document.querySelectorAll(".chmod-cb").forEach((cb) => {
    if (cb.checked) sums[Number(cb.dataset.who)] += Number(cb.dataset.val);
  });
  const sym = sums
    .map((n) => `${n & 4 ? "r" : "-"}${n & 2 ? "w" : "-"}${n & 1 ? "x" : "-"}`)
    .join("");
  const code = sums.join("");
  let note = "(Custom Mode)";
  if (code === "600") note = "(Private SSH Key Safe ✓)";
  else if (code === "644") note = "(Standard Public Web File)";
  else if (code === "755") note = "(Executable Script / Folder)";
  else if (code === "777") note = "(DANGER: World-Writable!)";
  const el = document.getElementById("chmod-result");
  if (el) el.textContent = `chmod ${code}  →  -${sym} ${note}`;
}
document.querySelectorAll(".chmod-cb").forEach((cb) => cb.addEventListener("change", updateChmodCalc));

// 7. 6-Domain Skill Progress Bars, 10 Medals & Certificate Renderer
function renderSkillsAndBadges() {
  const solvedMap = serverState.solved || {};
  const solvedNums = Object.keys(solvedMap).filter((k) => solvedMap[k]).map(Number);
  const solvedTotal = solvedNums.length;

  const domains = [
    { name: "HTTP & Proxy Analysis", range: [1, 60] },
    { name: "Linux CLI & Hardening", range: [61, 100] },
    { name: "Access Control & IDOR", range: [101, 140] },
    { name: "API, SQL & JWT Defense", range: [141, 200] },
    { name: "Zero-Trust & SOC Forensics", range: [201, 300] },
    { name: "Cloud, AI & Principal Architect", range: [301, 500] }
  ];

  const wrap = document.getElementById("skill-bars-wrap");
  if (wrap) {
    wrap.innerHTML = domains
      .map((d) => {
        const total = d.range[1] - d.range[0] + 1;
        const done = solvedNums.filter((n) => n >= d.range[0] && n <= d.range[1]).length;
        const pct = Math.round((done / total) * 100);
        return `
          <div>
            <div class="skill-row-head"><span>${d.name}</span><span>${done}/${total} (${pct}%)</span></div>
            <div class="skill-track"><div class="skill-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      })
      .join("");
  }

  const medals = [
    { icon: "⚡", title: "First Solve", ok: solvedTotal >= 1 },
    { icon: "🧠", title: "5 Classes Clear", ok: solvedTotal >= 5 },
    { icon: "🦊", title: "Burp Specialist", ok: solvedNums.some((n) => n % 6 === 2 || n % 6 === 4) },
    { icon: "💻", title: "Kali Operator", ok: solvedNums.filter((n) => n % 6 !== 2 && n % 6 !== 4).length >= 2 },
    { icon: "💎", title: "150+ XP Bank", ok: (serverState.xp || 0) >= 150 },
    { icon: "🏁", title: "Track 1 Complete", ok: solvedTotal >= 20 },
    { icon: "🛡", title: "50 Milestone", ok: solvedTotal >= 50 },
    { icon: "🎓", title: "Beginner Grad", ok: solvedTotal >= 100 },
    { icon: "🚀", title: "Mid Tier Grad", ok: solvedTotal >= 200 },
    { icon: "🏆", title: "Master 300", ok: solvedTotal >= 300 },
    { icon: "👑", title: "Legend 500", ok: solvedTotal >= 500 }
  ];

  const bGrid = document.getElementById("badges-grid");
  if (bGrid) {
    bGrid.innerHTML = medals
      .map((m) => `<div class="medal-card ${m.ok ? "earned" : ""}"><strong>${m.icon} ${m.title}</strong><div>${m.ok ? "Unlocked ✓" : "Locked"}</div></div>`)
      .join("");
  }

  const rank =
    solvedTotal >= 200
      ? "👑 Master Security Architect"
      : solvedTotal >= 100
      ? "🚀 Intermediate Security Analyst"
      : solvedTotal >= 20
      ? "🛡 Junior Defender"
      : "★ Cyber Apprentice";
  const rEl = document.getElementById("cert-rank-title");
  const sEl = document.getElementById("cert-stats-line");
  const tEl = document.getElementById("cert-tracks-line");
  if (rEl) rEl.textContent = rank;
  if (sEl) sEl.textContent = `${solvedTotal} / 500 Classes Verified • ${serverState.xp || 0} XP`;
  const tracksCleared = Math.floor(solvedTotal / 20);
  if (tEl) {
    tEl.textContent = tracksCleared > 0
      ? `Official Seal: ${tracksCleared} Full Training Track(s) Completed`
      : "Complete 20 Classes to unlock your Track 1 Seal!";
  }
}

onEl("print-cert-btn", "click", () => {
  renderSkillsAndBadges();
  window.print();
});

// 8. Per-Class Personal Analyst Notebook + Markdown Export
function getActiveNotesStorageKey() {
  const sess = getActiveSession();
  return sess && sess.loginId ? `kratius_notes_v10_${sess.loginId}` : NOTES_KEY;
}
function getAllNotes() {
  try {
    return JSON.parse(localStorage.getItem(getActiveNotesStorageKey()) || "{}");
  } catch (_) {
    return {};
  }
}
function loadCurrentClassNote() {
  const m = getMission();
  const notes = getAllNotes();
  const h = document.getElementById("notes-heading");
  const inp = document.getElementById("class-note-input");
  if (h) h.textContent = `📝 Field Notes — ${m.title}`;
  if (inp) inp.value = notes[m.code] || "";
}
onEl("save-note-btn", "click", () => {
  if (!isLoggedIn()) {
    openAuthModal("signup", "🔐 Sign Up or Log In to save permanent study notes under your personal account!");
    return;
  }
  const m = getMission();
  const notes = getAllNotes();
  notes[m.code] = document.getElementById("class-note-input").value;
  localStorage.setItem(getActiveNotesStorageKey(), JSON.stringify(notes));
  pushAIMessage(`💾 Saved your field note for Class #${m.code}!`, "event");
});
onEl("export-notes-btn", "click", () => {
  const notes = getAllNotes();
  const keys = Object.keys(notes).filter((k) => notes[k].trim()).sort();
  if (!keys.length) {
    pushAIMessage("Write and save at least one class note before exporting!", "warn");
    return;
  }
  const md = `# Kratius Security Lab — Personal Study Notes\n\n` +
    keys.map((code) => `## Class #${code}\n${notes[code]}\n`).join("\n");
  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "kratius-study-notes.md";
  a.click();
});

// 9. Brain-Powered +15 XP Security Flash Drill (Legitimate way to earn XP back when at 0 XP!)
const FLASH_DRILLS = [
  {
    q: "Why should a private SSH key on Linux use 'chmod 600' instead of 'chmod 644'?",
    opts: ["644 deletes the file on reboot", "600 restricts read/write strictly to the file owner so other local accounts cannot read the key", "600 compresses the key"],
    ans: 1
  },
  {
    q: "What is the main security difference between Base64 encoding and AES-GCM encryption?",
    opts: ["Base64 uses a public alphabet with zero secret key—anyone can decode it instantly", "Base64 is stronger than AES", "Base64 hashes passwords"],
    ans: 0
  },
  {
    q: "Why must login forms submit credentials via HTTP POST instead of HTTP GET?",
    opts: ["GET requests cannot use HTTPS", "GET places parameters in the URL query string, leaking secrets into browser history and server access logs", "POST automatically hashes SQL"],
    ans: 1
  },
  {
    q: "Which Set-Cookie flag blocks malicious client-side JavaScript from reading session cookies via document.cookie?",
    opts: ["HttpOnly", "Cache-Control", "Access-Control-Allow-Origin"],
    ans: 0
  },
  {
    q: "How do Prepared Statements ('?') stop SQL Injection?",
    opts: ["They delete the word SELECT", "They compile the SQL structure before binding user input strictly as non-executable literal data", "They hide errors in Base64"],
    ans: 1
  },
  {
    q: "What causes an Insecure Direct Object Reference (IDOR) bug?",
    opts: ["Fetching a database record by user-supplied ID without checking that the logged-in session owns that record", "Using dark mode CSS", "Enabling HSTS"],
    ans: 0
  },
  {
    q: "Why should a JWT server reject tokens with header { \"alg\": \"none\" }?",
    opts: ["Because 'alg: none' disables signature checks, letting anyone forge admin claims", "Because JSON cannot hold strings", "Because HTTPS forbids JWTs"],
    ans: 0
  },
  {
    q: "What is the main danger of exposing Postgres port 5432 to 0.0.0.0/0?",
    opts: ["Automated bots on the public internet can probe and brute-force your database directly", "It slows down CSS animations", "It blocks HTTPS port 443"],
    ans: 0
  },
  {
    q: "In a phishing email, why is a mismatched 'Reply-To' lookalike domain a critical red flag?",
    opts: ["It tricks victims into sending replies or credentials to an attacker-controlled domain", "It means the email is encrypted", "It speeds up mail delivery"],
    ans: 0
  },
  {
    q: "Why does 'ss -tulnp' help defenders auditing a Linux server?",
    opts: ["It lists all active listening TCP/UDP ports and the processes bound to them so unexpected open ports are spotted", "It deletes old log files", "It encrypts SSH keys"],
    ans: 0
  },
  {
    q: "What does the 'X-Content-Type-Options: nosniff' header prevent?",
    opts: ["Stops browsers from guessing/executing uploaded text or image files as scripts or HTML", "Blocks all CSS stylesheets", "Compresses cookies"],
    ans: 0
  },
  {
    q: "Why is 'Access-Control-Allow-Origin: *' unsafe when paired with user cookies/credentials?",
    opts: ["Browsers forbid wildcard + credentials, and reflecting arbitrary origins lets malicious sites read private user data", "It disables TLS 1.3", "It deletes localStorage"],
    ans: 0
  },
  {
    q: "In OAuth2 for mobile/SPA apps, what does PKCE protect against?",
    opts: ["Prevents an attacker who intercepts an authorization code from redeeming it without the original code_verifier", "Replaces HTTPS with HTTP", "Hides HTML comments"],
    ans: 0
  },
  {
    q: "Why must passwords be stored with Argon2id or PBKDF2 + unique random salts instead of plain SHA-256?",
    opts: ["Slow salted key-derivation functions stop rainbow-table lookups and slow down offline GPU cracking", "SHA-256 cannot hash letters", "Salts make passwords shorter"],
    ans: 0
  }
];
let drillOrder = [];
let drillIndex = 0;

function getNextUniqueDrill() {
  if (!drillOrder.length || drillIndex >= drillOrder.length) {
    drillOrder = FLASH_DRILLS.map((_, i) => i).sort(() => Math.random() - 0.5);
    drillIndex = 0;
  }
  return FLASH_DRILLS[drillOrder[drillIndex++]];
}

onEl("open-drill-btn", "click", () => {
  const item = getNextUniqueDrill();
  document.getElementById("drill-question").textContent = item.q;
  const fb = document.getElementById("drill-feedback");
  fb.style.display = "none";
  const box = document.getElementById("drill-choices");
  box.innerHTML = "";
  item.opts.forEach((optText, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "choice-btn";
    b.textContent = optText;
    b.addEventListener("click", async () => {
      fb.style.display = "block";
      if (idx === item.ans) {
        b.classList.add("correct");
        box.querySelectorAll("button").forEach((x) => (x.disabled = true));
        if (isStaticHosted) {
          const sdb = loadStaticDb();
          sdb.xp += 15;
          saveStaticDb(sdb);
        } else {
          await fetch("/api/bonus-drill", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ passed: true })
          });
        }
        await apiGetState();
        renderHUDHeader();
        playUiChime("step");
        fb.textContent = "Spot on! +15 XP earned and added to your balance!";
        pushAIMessage("⚡ +15 XP earned from Security Brain Drill!", "event");
      } else {
        b.classList.add("wrong");
        fb.textContent = "Not quite—think carefully about the core security boundary and try another choice!";
      }
    });
    box.appendChild(b);
  });
  document.getElementById("drill-modal").classList.add("show");
});

onEl("close-drill-btn", "click", () => {
  document.getElementById("drill-modal").classList.remove("show");
});

// 10. PWA Service Worker & Install App Button (Android, iOS, Windows, macOS)
let deferredPwaPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPwaPrompt = e;
  const btn = document.getElementById("install-pwa-btn");
  if (btn) btn.style.display = "inline-block";
});
onEl("install-pwa-btn", "click", async () => {
  if (!deferredPwaPrompt) return;
  deferredPwaPrompt.prompt();
  await deferredPwaPrompt.userChoice;
  deferredPwaPrompt = null;
  const ib = document.getElementById("install-pwa-btn");
  if (ib) ib.style.display = "none";
});
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((reg) => reg.update()).catch(() => {});
}

// 11. Public Multi-Learner Profile, Career Path & Cross-Device Save Code Sync
const PROFILE_KEY = "kratius_public_profile_v7";
const HOF_KEY = "kratius_ctf_hof_v7";

function loadProfile() {
  const sess = getActiveSession();
  if (sess && sess.loginId) {
    return {
      name: sess.displayName || sess.loginId,
      avatar: sess.avatar || "🛡",
      path: sess.careerPath || "Full-Stack Cyber",
      loginId: sess.loginId,
      onboarded: true
    };
  }
  return { name: "Guest Trainee", avatar: "👤", path: "Guest Preview", onboarded: false };
}

function saveProfile(p) {
  const sess = getActiveSession();
  if (sess && sess.loginId) {
    sess.displayName = p.name;
    sess.avatar = p.avatar;
    sess.careerPath = p.path;
    setActiveSession(sess);
    const vault = loadAccountsVault();
    if (vault[sess.loginId]) {
      vault[sess.loginId].displayName = p.name;
      vault[sess.loginId].avatar = p.avatar;
      vault[sess.loginId].careerPath = p.path;
      saveAccountsVault(vault);
    }
  }
  localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
}

function applyProfileToUI() {
  const logged = isLoggedIn();
  const p = loadProfile();
  const cEl = document.getElementById("learner-callsign");
  const aEl = document.getElementById("learner-avatar");
  const pEl = document.getElementById("learner-path-label");
  const certName = document.getElementById("cert-student-name");
  if (cEl) cEl.textContent = logged ? p.name : "Guest Trainee";
  if (aEl) aEl.textContent = logged ? p.avatar : "👤";
  if (pEl) pEl.textContent = logged ? `Path: ${p.path}` : "Tap Sign Up to Unlock #002–#500";
  if (certName) certName.textContent = logged ? p.name : "Guest Trainee (Sign Up to Verify)";
  const logoutBtn = document.getElementById("logout-account-btn");
  if (logoutBtn) logoutBtn.style.display = logged ? "block" : "none";
  updatePathRecommendationChip(getMission());
}

function updatePathRecommendationChip(m) {
  const chip = document.getElementById("path-rec-chip");
  if (!chip || !m) return;
  const p = loadProfile();
  const map = {
    "SOC & Blue Team": [1, 2, 9, 10, 14, 15],
    "AppSec & Bug Bounty": [1, 3, 4, 5, 6, 7, 8, 15],
    "Cloud & Zero-Trust": [2, 8, 10, 11, 12, 13, 15]
  };
  const tracks = map[p.path];
  chip.style.display = tracks && tracks.includes(m.trackId) ? "inline-block" : "none";
}

/* AUTHENTICATION MODAL & ACCOUNT CONTROLLERS */
function switchAuthTab(mode) {
  const isSu = mode === "signup";
  const suBtn = document.getElementById("tab-signup-mode");
  const liBtn = document.getElementById("tab-login-mode");
  const suForm = document.getElementById("signup-form");
  const liForm = document.getElementById("login-form");
  if (suBtn) suBtn.classList.toggle("active", isSu);
  if (liBtn) liBtn.classList.toggle("active", !isSu);
  if (suForm) suForm.style.display = isSu ? "block" : "none";
  if (liForm) liForm.style.display = isSu ? "none" : "block";
  const suErr = document.getElementById("su-error");
  const liErr = document.getElementById("li-error");
  if (suErr) suErr.style.display = "none";
  if (liErr) liErr.style.display = "none";
}

function openAuthModal(mode = "signup", customBannerText = "") {
  switchAuthTab(mode);
  const banner = document.getElementById("auth-gate-banner");
  if (banner) {
    banner.textContent =
      customBannerText ||
      "🚀 Create a free account (or Log In) to save your XP, unlock Classes #002–#500, and earn verified certificates!";
  }
  const cfg = getSupabaseConfig();
  const sbUrlEl = document.getElementById("sb-url-input");
  const sbKeyEl = document.getElementById("sb-key-input");
  if (sbUrlEl) sbUrlEl.value = cfg ? cfg.url : "";
  if (sbKeyEl) sbKeyEl.value = cfg ? cfg.anonKey : "";
  document.getElementById("auth-modal").classList.add("show");
}

onEl("tab-signup-mode", "click", () => switchAuthTab("signup"));
onEl("tab-login-mode", "click", () => switchAuthTab("login"));
onEl("close-auth-btn", "click", () => document.getElementById("auth-modal").classList.remove("show"));

onEl("sidebar-auth-btn", "click", () => {
  if (isLoggedIn()) openProfileModal();
  else openAuthModal("signup");
});

document.querySelectorAll(".pw-eye-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const inp = document.getElementById(btn.dataset.target);
    if (inp) inp.type = inp.type === "password" ? "text" : "password";
  });
});

onEl("save-sb-config-btn", "click", () => {
  const url = document.getElementById("sb-url-input").value.trim();
  const anonKey = document.getElementById("sb-key-input").value.trim();
  if (!url || !anonKey) return alert("Enter both Supabase Project URL and public anon key.");
  localStorage.setItem(SUPABASE_CFG_KEY, JSON.stringify({ url, anonKey }));
  pushAIMessage("☁️ Supabase Cloud Auth & Sync connected!", "event");
});

onEl("clear-sb-config-btn", "click", () => {
  localStorage.removeItem(SUPABASE_CFG_KEY);
  document.getElementById("sb-url-input").value = "";
  document.getElementById("sb-key-input").value = "";
  pushAIMessage("Switched back to built-in PBKDF2 local account vault.", "event");
});

onEl("signup-form", "submit", async (e) => {
  e.preventDefault();
  const displayName = document.getElementById("su-name").value.trim();
  const identifier = document.getElementById("su-id").value.trim().toLowerCase();
  const password = document.getElementById("su-pw").value;
  const avatar = document.getElementById("su-avatar").value;
  const careerPath = document.getElementById("su-path").value;
  const errEl = document.getElementById("su-error");
  errEl.style.display = "none";

  if (identifier.length < 3) {
    errEl.textContent = "Email or username must be at least 3 characters.";
    errEl.style.display = "block";
    return;
  }
  if (password.length < 6) {
    errEl.textContent = "Password must be at least 6 characters.";
    errEl.style.display = "block";
    return;
  }

  try {
    const sbCfg = getSupabaseConfig();
    let sbSession = null;
    let sbNeedsConfirm = false;
    if (sbCfg && identifier.includes("@")) {
      const sbRes = await fetch(`${sbCfg.url.replace(/\/$/, "")}/auth/v1/signup`, {
        method: "POST",
        headers: { apikey: sbCfg.anonKey, "Content-Type": "application/json" },
        body: JSON.stringify({ email: identifier, password, data: { display_name: displayName, avatar, career_path: careerPath } })
      });
      const sbJson = await sbRes.json();
      if (!sbRes.ok) throw new Error(sbJson.msg || sbJson.error_description || "Supabase signup failed.");
      if (sbJson.access_token && sbJson.user) {
        sbSession = { sbAccessToken: sbJson.access_token, sbRefreshToken: sbJson.refresh_token || "", sbUserId: sbJson.user.id };
      } else if (sbJson.id || (sbJson.user && sbJson.user.id)) {
        sbNeedsConfirm = true;
      }
    }

    if (!isStaticHosted) {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, displayName, password, avatar, careerPath })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not create account.");
      setActiveSession({
        loginId: identifier,
        displayName,
        avatar,
        careerPath,
        sessionToken: data.sessionToken,
        ...(sbSession || {})
      });
    } else {
      const vault = loadAccountsVault();
      if (vault[identifier]) {
        throw new Error("That email or username is already registered—switch to the Log In tab!");
      }
      let guestRaw = null;
      try { guestRaw = JSON.parse(localStorage.getItem(GUEST_STORE_KEY) || "null"); } catch (_) {}
      const guestSolved1 = Boolean(guestRaw && guestRaw.solved && guestRaw.solved["1"]);

      const saltBytes = new Uint8Array(16);
      window.crypto.getRandomValues(saltBytes);
      const saltHex = Array.from(saltBytes).map((b) => b.toString(16).padStart(2, "0")).join("");
      const hashHex = await derivePbkdf2Hex(password, saltHex);

      vault[identifier] = {
        loginId: identifier,
        displayName,
        avatar,
        careerPath,
        saltHex,
        hashHex,
        createdAt: new Date().toISOString()
      };
      saveAccountsVault(vault);

      setActiveSession({
        loginId: identifier,
        displayName,
        avatar,
        careerPath,
        ...(sbSession || {})
      });

      const userDb = createFreshDbObject();
      if (guestSolved1) {
        userDb.solved = { "1": true };
        userDb.steps = { "1": 3 };
        userDb.unlockedMax = 2;
        userDb.activeNum = 2;
        userDb.xp = Math.max(guestRaw.xp || 0, 100);
      } else if (guestRaw) {
        userDb.xp = guestRaw.xp || 0;
        userDb.steps = guestRaw.steps || {};
      }
      saveStaticDb(userDb);
      localStorage.removeItem(GUEST_STORE_KEY);
    }

    document.getElementById("signup-form").reset();
    document.getElementById("auth-modal").classList.remove("show");
    await boot();
    playUiChime("win");
    reportAdminEvent("signup", { displayName, loginId: identifier, careerPath });
    pushAIMessage(
      sbSession
        ? `☁️ Cloud account created & synced! Welcome aboard, ${displayName} (@${identifier})!`
        : sbNeedsConfirm
          ? `🎉 Account created! Check ${identifier} for your Supabase confirmation email to enable cross-device cloud sync—you can start training right now!`
          : `🎉 Account created! Welcome aboard, ${displayName}—your progress is now saved under @${identifier}!`,
      "event"
    );
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = "block";
  }
});

onEl("login-form", "submit", async (e) => {
  e.preventDefault();
  const identifier = document.getElementById("li-id").value.trim().toLowerCase();
  const password = document.getElementById("li-pw").value;
  const errEl = document.getElementById("li-error");
  errEl.style.display = "none";

  try {
    const sbCfg = getSupabaseConfig();
    let sbSession = null;
    let cloudRow = null;

    if (sbCfg && identifier.includes("@")) {
      const sbRes = await fetch(`${sbCfg.url.replace(/\/$/, "")}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { apikey: sbCfg.anonKey, "Content-Type": "application/json" },
        body: JSON.stringify({ email: identifier, password })
      });
      const sbJson = await sbRes.json();
      if (!sbRes.ok) throw new Error(sbJson.error_description || "Invalid cloud email or password.");
      sbSession = { sbAccessToken: sbJson.access_token, sbUserId: sbJson.user.id };

      const pullRes = await fetch(`${sbCfg.url.replace(/\/$/, "")}/rest/v1/kratius_learners?user_id=eq.${sbJson.user.id}&select=*`, {
        headers: { apikey: sbCfg.anonKey, Authorization: `Bearer ${sbJson.access_token}` }
      });
      if (pullRes.ok) {
        const rows = await pullRes.json();
        if (rows && rows[0]) cloudRow = rows[0];
      }
    }

    if (!isStaticHosted) {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Invalid username or password.");
      setActiveSession({
        loginId: identifier,
        displayName: data.user.displayName,
        avatar: data.user.avatar,
        careerPath: data.user.careerPath,
        sessionToken: data.sessionToken,
        ...(sbSession || {})
      });
    } else {
      const vault = loadAccountsVault();
      const rec = vault[identifier];
      if (!rec && !sbSession) {
        throw new Error("No account found for that email/username—create one in the Create Account tab!");
      }
      if (rec && !sbSession) {
        const checkHash = await derivePbkdf2Hex(password, rec.saltHex);
        if (checkHash !== rec.hashHex) {
          throw new Error("Incorrect password—please try again.");
        }
      }
      setActiveSession({
        loginId: identifier,
        displayName: cloudRow ? cloudRow.username : (rec ? rec.displayName : identifier),
        avatar: cloudRow ? cloudRow.avatar : (rec ? rec.avatar : "🛡"),
        careerPath: cloudRow ? cloudRow.career_path : (rec ? rec.careerPath : "Full-Stack Cyber"),
        ...(sbSession || {})
      });

      if (cloudRow) {
        const localDb = loadStaticDb();
        if ((cloudRow.unlocked_max || 1) >= (localDb.unlockedMax || 1)) {
          saveStaticDb({
            ...localDb,
            xp: cloudRow.xp || 0,
            unlockedMax: cloudRow.unlocked_max || 1,
            activeNum: cloudRow.active_num || 1,
            solved: cloudRow.solved || {},
            steps: cloudRow.steps || {}
          });
        }
      }
    }

    document.getElementById("login-form").reset();
    document.getElementById("auth-modal").classList.remove("show");
    await boot();
    playUiChime("step");
    reportAdminEvent("login", { loginId: identifier, displayName: loadProfile().name });
    pushAIMessage(`🔐 Welcome back, ${loadProfile().name}! Loaded your saved progress.`, "event");
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = "block";
  }
});

onEl("logout-account-btn", "click", async () => {
  setActiveSession(null);
  document.getElementById("profile-modal").classList.remove("show");
  document.getElementById("ai-feed").innerHTML = "";
  await boot();
  pushAIMessage("👋 Logged out cleanly—now in Guest Preview Mode (Class #001 Free).", "event");
});

function openProfileModal() {
  if (!isLoggedIn()) {
    openAuthModal("signup");
    return;
  }
  const p = loadProfile();
  document.getElementById("prof-name-input").value = p.name || "";
  document.getElementById("prof-path-select").value = p.path || "Full-Stack Cyber";
  document.querySelectorAll(".av-choice").forEach((b) => b.classList.toggle("active", b.dataset.av === p.avatar));
  document.getElementById("profile-modal").classList.add("show");
}

onEl("open-profile-btn", "click", openProfileModal);
onEl("sync-progress-btn", "click", openProfileModal);
onEl("edit-cert-name-btn", "click", openProfileModal);
onEl("close-profile-btn", "click", () => {
  document.getElementById("profile-modal").classList.remove("show");
});

document.querySelectorAll(".av-choice").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".av-choice").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

onEl("save-profile-btn", "click", () => {
  const activeAv = document.querySelector(".av-choice.active");
  const cleanName = document.getElementById("prof-name-input").value.trim() || "Cyber Trainee";
  const pathVal = document.getElementById("prof-path-select").value;
  saveProfile({
    name: cleanName,
    avatar: activeAv ? activeAv.dataset.av : "🛡",
    path: pathVal,
    onboarded: true
  });
  applyProfileToUI();
  renderSkillsAndBadges();
  document.getElementById("profile-modal").classList.remove("show");
  pushAIMessage(`✓ Profile updated (${cleanName} • ${pathVal})!`, "event");
});

// Cross-Device Portable Save Code (Checksummed Base64 Bundle)
function checksumStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase();
}

onEl("export-sync-btn", "click", async () => {
  const bundle = JSON.stringify({
    profile: loadProfile(),
    notes: getAllNotes(),
    staticDb: isStaticHosted ? loadStaticDb() : {
      unlockedMax: serverState.unlockedMax,
      activeNum: serverState.activeNum,
      xp: serverState.xp,
      solved: serverState.solved,
      steps: serverState.steps
    }
  });
  const b64 = btoa(unescape(encodeURIComponent(bundle)));
  const code = `KSLSYNC.${b64}.${checksumStr(b64)}`;
  document.getElementById("sync-code-input").value = code;
  try {
    await navigator.clipboard.writeText(code);
    pushAIMessage("📋 Copied your portable Save Code! Paste it on any phone or laptop to sync your progress.", "event");
  } catch (_) {
    pushAIMessage("Save Code generated in the box—select and copy it to move devices!", "event");
  }
});

onEl("import-sync-btn", "click", async () => {
  const raw = document.getElementById("sync-code-input").value.trim();
  const parts = raw.split(".");
  if (parts.length !== 3 || parts[0] !== "KSLSYNC" || checksumStr(parts[1]) !== parts[2]) {
    alert("Invalid or corrupted Kratius Save Code! Make sure you copied the entire KSLSYNC... string.");
    return;
  }
  try {
    const data = JSON.parse(decodeURIComponent(escape(atob(parts[1]))));
    if (data.profile) saveProfile(data.profile);
    if (data.notes) localStorage.setItem(NOTES_KEY, JSON.stringify(data.notes));
    if (data.staticDb) {
      const cur = loadStaticDb();
      saveStaticDb({ ...cur, ...data.staticDb });
    }
    document.getElementById("profile-modal").classList.remove("show");
    await boot();
    pushAIMessage("🔄 Device Sync Complete! Progress, profile, and notes restored.", "event");
  } catch (_) {
    alert("Could not parse Save Code.");
  }
});

// 12. Visual 15-Track Career Roadmap & Multi-OS Open-Source Lab Guide
const OS_GUIDES = {
  win: `Windows 10/11 + WSL Kali Setup:
1. Open PowerShell -> wsl --install -d kali-linux
2. Install Burp Suite Community & route a dedicated Chrome profile to 127.0.0.1:8080
3. Optional local targets: docker compose up -d (binds safely to 127.0.0.1 only!)`,
  mac: `macOS (Apple Silicon / Intel) Setup:
1. Use built-in Terminal / iTerm2 (curl, grep, chmod, ssh included out of the box!)
2. Install Burp Suite Community (macOS ARM64/x64) -> Proxy Listener 127.0.0.1:8080
3. Optional local targets via OrbStack or Docker Desktop: docker compose up -d`,
  linux: `Ubuntu / Debian / Kali / Fedora Setup:
1. Native bash/zsh terminal already includes curl, ss, grep, chmod, sha256sum!
2. Launch Burp Suite Community & Chromium with --proxy-server="http://127.0.0.1:8080"
3. Optional local targets: docker compose up -d`,
  mobile: `iPhone / iPad / Android Phone Mode:
• Zero external installation needed!
• All 500 classes, the Linux Terminal simulator, Burp Repeater editor, Cyber Toolkit, and CTF Exams run 100% inside your mobile browser.
• Tap Share -> 'Add to Home Screen' to install Kratius Lab as a full-screen offline-ready app!`
};

function renderOsGuide(osKey = "win") {
  const box = document.getElementById("os-setup-guide");
  if (box) box.textContent = OS_GUIDES[osKey] || OS_GUIDES.win;
}
document.querySelectorAll(".os-tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".os-tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderOsGuide(btn.dataset.os);
  });
});

function renderRoadmapGrid() {
  const grid = document.getElementById("roadmap-tracks-grid");
  if (!grid) return;
  const solvedMap = serverState.solved || {};
  const cards = [];
  for (let t = 1; t <= 25; t++) {
    const startNum = (t - 1) * 20 + 1;
    const firstM = getMissionByNum(startNum);
    let doneInTrack = 0;
    for (let n = startNum; n < startNum + 20; n++) {
      if (solvedMap[String(n)]) doneInTrack++;
    }
    const unlocked = isUnlocked(startNum);
    cards.push(`
      <div class="roadmap-card ${unlocked ? "" : "rm-locked"}" data-jump="${startNum}">
        <div style="display:flex; justify-content:space-between; font-size:0.68rem; color:var(--muted);">
          <span>${firstM.level}</span>
          <span>${unlocked ? `${doneInTrack}/20` : "🔒 Locked"}</span>
        </div>
        <strong style="display:block; margin:0.2rem 0; color:var(--cyan);">${firstM.trackName}</strong>
        <div class="skill-track"><div class="skill-fill" style="width:${Math.round((doneInTrack / 20) * 100)}%"></div></div>
      </div>
    `);
  }
  grid.innerHTML = cards.join("");
  grid.querySelectorAll(".roadmap-card").forEach((card) => {
    card.addEventListener("click", async () => {
      const targetNum = Number(card.dataset.jump);
      if (!isUnlocked(targetNum)) {
        pushAIMessage(`Complete previous classes first to unlock Track ${Math.ceil(targetNum / 20)}!`, "warn");
        return;
      }
      // Reset sidebar filters so the class list never goes empty when jumping from Roadmap!
      uiFilter.tier = "all";
      uiFilter.track = "all";
      uiFilter.search = "";
      document.getElementById("track-select").value = "all";
      document.getElementById("search-input").value = "";
      document.querySelectorAll(".tier-btn").forEach((b) => b.classList.toggle("active", b.dataset.tier === "all"));
      await selectMission(targetNum, true);
    });
  });
}

// 13. Plain-English Zero-Jargon Cyber Glossary (For True Beginners!)
const CYBER_GLOSSARY = [
  ["HTTP & HTTPS", "The language browsers and servers speak. HTTPS wraps it in a TLS encrypted tunnel so eavesdroppers on Wi-Fi can't read it."],
  ["IP Address & Port", "An IP is like a building's street address (127.0.0.1 = your own machine); a Port (like :8090 or :443) is the specific apartment door."],
  ["HTTP Header", "Extra sticky-notes attached to the top of a web request or response carrying cookies, content types, and security rules."],
  ["GET vs POST", "GET asks to fetch a page (parameters show in the URL); POST submits data inside a separate body so secrets stay out of URLs."],
  ["Base64 Encoding", "Translates data into plain A-Z/0-9 letters for safe travel. Anyone can decode it without a key—it is NOT encryption!"],
  ["SHA-256 Hashing", "A one-way digital fingerprint. Changing even one letter produces a completely different hash, proving file integrity."],
  ["Proxy (Burp Suite)", "Sits safely between your browser and a local target app so you can read and test raw HTTP requests line by line."],
  ["Cookie & Session", "Because HTTP forgets who you are after each click, the server hands your browser a random Session ID cookie badge."],
  ["HttpOnly & Secure Flags", "HttpOnly hides cookies from browser JavaScript; Secure ensures cookies only travel over encrypted HTTPS."],
  ["SameSite & CSRF", "Stops a malicious tab from tricking your browser into silently submitting actions to another site where you're logged in."],
  ["XSS (Output Encoding)", "Happens when untrusted text is echoed as raw HTML code. Escaping '<' into '&lt;' neutralizes it into harmless text."],
  ["IDOR / BOLA", "Changing '/invoice/101' to '/invoice/102' and seeing someone else's data because the server forgot to verify record ownership."],
  ["SQL Parameterization (?)", "Pre-compiles the database SQL command first and binds user input strictly as literal data so input can never become SQL code."],
  ["JWT (JSON Web Token)", "A 3-part signed API passport (Header.Payload.Signature). Servers must strictly verify the signature and reject 'alg: none'."],
  ["CORS Policy", "Controls which external websites are allowed to read API responses from a user's browser."],
  ["chmod 600", "Linux permission locking a sensitive file (like an SSH private key) to Owner Read+Write only (-rw-------)."],
  ["HSTS", "Tells browsers to ONLY connect via HTTPS and never downgrade to unencrypted HTTP."],
  ["SSRF", "Tricking a backend server into fetching internal private network addresses (like 127.0.0.1 or cloud metadata)."],
  ["PKCE (OAuth2)", "Protects login authorization codes with a one-time cryptographic proof so intercepted codes can't be redeemed."],
  ["Zero-Trust Architecture", "Never assuming a request is safe just because it came from inside the internal network—verify identity on every hop."]
];

function renderGlossary(filterText = "") {
  const box = document.getElementById("glossary-list");
  if (!box) return;
  const q = filterText.toLowerCase().trim();
  const matches = CYBER_GLOSSARY.filter(([term, desc]) => !q || term.toLowerCase().includes(q) || desc.toLowerCase().includes(q));
  box.innerHTML = "";
  matches.forEach(([term, desc]) => {
    const item = document.createElement("div");
    item.className = "glossary-item";
    const strong = document.createElement("strong");
    strong.textContent = term;
    const span = document.createElement("span");
    span.textContent = desc;
    item.appendChild(strong);
    item.appendChild(span);
    box.appendChild(item);
  });
}
onEl("glossary-search", "input", (e) => renderGlossary(e.target.value));

// 14. Timed CTF Exam Arena + Personal Best Hall of Fame + Share Progress
const ARENA_BANK = {
  Beginner: [
    { q: "A developer encodes user roles in Base64 inside a header with no signature. Is it tamper-proof?", opts: ["Yes, Base64 requires a 256-bit key", "No, Base64 is public encoding that anyone can decode and modify", "Only over HTTP"], ans: 1 },
    { q: "Which Linux command restricts 'id_rsa.key' so ONLY the file owner can read and write it?", opts: ["chmod 777 id_rsa.key", "chmod 644 id_rsa.key", "chmod 600 id_rsa.key"], ans: 2 },
    { q: "What status code indicates the HTTP verb (e.g. GET instead of POST) is not allowed by the endpoint?", opts: ["200 OK", "405 Method Not Allowed", "301 Moved Permanently"], ans: 1 },
    { q: "Which cookie attribute blocks client-side scripts from accessing session cookies via document.cookie?", opts: ["HttpOnly", "ETag", "User-Agent"], ans: 0 },
    { q: "What is the safest way to insert untrusted plain text into a DOM element in JavaScript?", opts: ["element.innerHTML = input", "eval(input)", "element.textContent = input"], ans: 2 }
  ],
  Intermediate: [
    { q: "An API fetches '/api/orders/505' after checking login, without checking order.userId === session.userId. What flaw is this?", opts: ["Broken Object-Level Authorization (IDOR)", "TLS Downgrade", "DNS Rebinding"], ans: 0 },
    { q: "Which database pattern reliably prevents SQL Injection across user-supplied search strings?", opts: ["Stripping single quotes manually", "Prepared statements with '?' parameter binding", "Checking input length in CSS"], ans: 1 },
    { q: "Why is 'Access-Control-Allow-Origin: [Reflect Any Origin]' combined with 'Allow-Credentials: true' dangerous?", opts: ["It breaks CSS fonts", "Any untrusted website visited by the user can read their authenticated API data", "It disables HTTPS"], ans: 1 },
    { q: "An incoming JWT has header { \"alg\": \"none\" } and an empty signature. How must the API gateway respond?", opts: ["Accept if 'exp' is in the future", "Reject immediately—hard-pin allowed cryptographic algorithms on the server", "Decode Base64 twice"], ans: 1 },
    { q: "Which response header stops browsers from MIME-sniffing a non-script upload into executable HTML/JS?", opts: ["X-Content-Type-Options: nosniff", "Referer", "Accept-Encoding: gzip"], ans: 0 }
  ],
  Master: [
    { q: "In Zero-Trust service-to-service communication, how do microservices mutually prove workload identity?", opts: ["Trusting any internal 10.x.x.x IP", "Mutual TLS (mTLS) with short-lived workload certificates", "Hardcoded shared Basic Auth header"], ans: 1 },
    { q: "Which OAuth2 extension binds authorization codes to the client that initiated the flow?", opts: ["PKCE (code_challenge & code_verifier)", "Plain implicit grant", "Wildcard redirect_uri"], ans: 0 },
    { q: "In Node.js, why is child_process.execFile(bin, [userArg]) safer than child_process.exec(bin + ' ' + userArg)?", opts: ["execFile runs faster CSS", "execFile passes arguments as an array directly without invoking a command shell interpreter", "exec encrypts stdout"], ans: 1 },
    { q: "How should an API defend against SSRF in a webhook preview fetcher?", opts: ["Enforce strict outbound domain allowlisting and block loopback/private/cloud-metadata IP ranges after DNS resolution", "Check that URL starts with http", "Base64-encode the URL"], ans: 0 },
    { q: "What happens in OAuth refresh-token rotation if an already-used refresh token is replayed?", opts: ["Issue two tokens", "Detect token theft and immediately revoke the entire active refresh-token family", "Extend lifetime by 30 days"], ans: 1 }
  ]
};

let arenaTimer = null;
let arenaState = null;

function renderHallOfFame() {
  const el = document.getElementById("hall-of-fame-list");
  if (!el) return;
  let list = [];
  try { list = JSON.parse(localStorage.getItem(HOF_KEY) || "[]"); } catch (_) {}
  if (!list.length) {
    el.textContent = "Complete any CTF Exam to record your official timed rank!";
    return;
  }
  el.textContent = list
    .slice(0, 6)
    .map((r, i) => `#${i + 1} [${r.tier}] ${r.name} — ${r.score}/5 (${r.timeLeft}s left) • ${r.date}`)
    .join("\n");
}

function stopArenaClock() {
  if (arenaTimer) clearInterval(arenaTimer);
  arenaTimer = null;
}

function renderArenaQuestion() {
  if (!arenaState) return;
  const item = arenaState.questions[arenaState.idx];
  document.getElementById("arena-progress-label").textContent = `${arenaState.tier} Exam — Scenario ${arenaState.idx + 1} / ${arenaState.questions.length}`;
  document.getElementById("arena-q-text").textContent = item.q;
  const box = document.getElementById("arena-q-opts");
  box.innerHTML = "";
  item.opts.forEach((txt, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "choice-btn";
    b.textContent = txt;
    b.addEventListener("click", async () => {
      if (i === item.ans) arenaState.score++;
      arenaState.idx++;
      if (arenaState.idx >= arenaState.questions.length) {
        await finishArenaExam();
      } else {
        renderArenaQuestion();
      }
    });
    box.appendChild(b);
  });
}

async function finishArenaExam() {
  stopArenaClock();
  if (arenaState) {
    reportAdminEvent("ctf_exam", {
      tier: arenaState.tier,
      score: `${arenaState.score}/${arenaState.questions.length}`
    });
  }
  document.getElementById("arena-active").style.display = "none";
  document.getElementById("arena-lobby").style.display = "block";
  const resEl = document.getElementById("arena-result");
  resEl.style.display = "block";

  const passed = arenaState.score >= 4;
  if (passed) {
    if (isStaticHosted) {
      const sdb = loadStaticDb();
      sdb.xp += 40;
      saveStaticDb(sdb);
    } else {
      await fetch("/api/bonus-drill", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passed: true }) });
      await fetch("/api/bonus-drill", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passed: true }) });
    }
    await apiGetState();
    renderHUDHeader();
    playUiChime("win");
  }

  let list = [];
  try { list = JSON.parse(localStorage.getItem(HOF_KEY) || "[]"); } catch (_) {}
  list.unshift({
    name: loadProfile().name,
    tier: arenaState.tier,
    score: arenaState.score,
    timeLeft: arenaState.seconds,
    date: new Date().toISOString().slice(0, 10)
  });
  localStorage.setItem(HOF_KEY, JSON.stringify(list.slice(0, 12)));
  renderHallOfFame();

  resEl.textContent = passed
    ? `🏆 EXAM PASSED (${arenaState.score}/5 with ${arenaState.seconds}s remaining)! Earned Bonus XP & recorded on Hall of Fame!`
    : `Scored ${arenaState.score}/5 — review the Cyber Dictionary in 🛠 Toolkit and try again for 4/5+!`;
}

document.querySelectorAll(".start-arena-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    stopArenaClock();
    const tier = btn.dataset.tier;
    const pool = [...(ARENA_BANK[tier] || [])].sort(() => Math.random() - 0.5).slice(0, 5);
    arenaState = { tier, questions: pool, idx: 0, score: 0, seconds: 150 };
    document.getElementById("arena-lobby").style.display = "none";
    document.getElementById("arena-result").style.display = "none";
    document.getElementById("arena-active").style.display = "block";
    renderArenaQuestion();
    arenaTimer = setInterval(() => {
      arenaState.seconds--;
      const mm = String(Math.floor(Math.max(0, arenaState.seconds) / 60)).padStart(2, "0");
      const ss = String(Math.max(0, arenaState.seconds) % 60).padStart(2, "0");
      document.getElementById("arena-timer-pill").textContent = `⏱ ${mm}:${ss}`;
      if (arenaState.seconds <= 0) finishArenaExam();
    }, 1000);
  });
});

onEl("share-progress-btn", "click", async () => {
  const p = loadProfile();
  const solvedTotal = getSolvedCount();
  const shareText = `${p.avatar} ${p.name} is training on Kratius Security Lab (${solvedTotal}/500 Classes Verified • ${serverState.xp || 0} XP • Path: ${p.path})! Join free: ${window.location.href}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: "Kratius Security Lab", text: shareText, url: window.location.href });
      return;
    } catch (_) {}
  }
  try {
    await navigator.clipboard.writeText(shareText);
    pushAIMessage("📣 Share card copied to clipboard—post it anywhere to invite friends!", "event");
  } catch (_) {}
});

// Keyboard shortcut '/' to search 300 classes quickly
window.addEventListener("keydown", (e) => {
  if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    e.preventDefault();
    document.getElementById("search-input").focus();
  }
});

setInterval(async () => {
  if (demoRunning) return;
  try {
    await apiGetState();
    renderLaptopWidget();
  } catch (_) {}
}, 5000);

async function boot() {
  initTheme();
  updateDailyStreak();
  initNeuralVoiceStatus();
  await apiGetState();
  applyProfileToUI();
  document.getElementById("term-output").innerHTML = "";
  writeTerm("Kratius Academy CLI ready — Type commands by hand (copy & paste disabled!).");
  renderMissionNav();
  renderHUDHeader();
  renderHandsOnToolPane();
  renderSimulator();
  updateChmodCalc();
  renderGlossary();
  renderOsGuide(/Mac/i.test(navigator.platform) ? "mac" : /Linux/i.test(navigator.platform) ? "linux" : /Android|iPhone|iPad/i.test(navigator.userAgent) ? "mobile" : "win");
  renderRoadmapGrid();
  renderHallOfFame();
  renderSkillsAndBadges();
  loadCurrentClassNote();
  const cur = getMission();
  setSubtitle(`Class #${cur.code} (${MECHANIC_LABELS[cur.mechanic]}): Solve the puzzle first, then complete ${cur.challengeMode}!`, false);
  pushAIMessage(
    "Welcome to Kratius Open Cyber Academy! Click your profile card on the top-left to set your Callsign, Career Track, or sync across Phone & Laptop—and try the new ⚔️ CTF Exam, 🗺 Career Roadmap, and 📖 Plain-English Cyber Dictionary!",
    "ai"
  );
}

// 15. Simple 36s Self-Paced Class Video Player + Zero-Jargon Everyday-English Quick Notes
const LESSON_NOTES_BY_MECHANIC = {
  "header-hunt": {
    learn: "Think of a website like an online package: the webpage is what's inside the box, and HTTP Headers are the shipping label on the outside! Base64 just turns text into plain letters for shipping—anyone can decode it, so it is NOT encryption.",
    why: "Security pros check HTTP headers every day to spot hidden API notes, leaked server details, and missing browser protections.",
    step1: "In Tab 1 (Puzzle): click each packet on the list until you find the API packet with X-Audit, click 'Decode Base64 Header', and pick why Base64 isn't encryption.",
    step2: "In Tab 2 (Kali Terminal): type the short 'curl -I ...' command shown on screen by hand and press Enter to reveal your live KSL-... Flag!",
    keywords: ["HTTP Headers = Shipping Label", "Status 200 = OK", "Base64 ≠ Lock"],
    nodeA: "Your Browser",
    packet: "Shipping Label (Headers)",
    nodeB: "Web Server"
  },
  "method-composer": {
    learn: "Think of HTTP GET like writing your password on the outside of a postcard—everyone can see it in the URL! HTTP POST puts your data inside a sealed envelope (the request body) so it stays out of browser history and logs.",
    why: "Sending logins or private changes via GET leaks secrets into browser history, Wi-Fi proxies, and server logs.",
    step1: "In Tab 1 (Puzzle): choose POST as the Method and application/json as Content-Type, then click 'Test Request Logic'.",
    step2: "In Tab 2 (Burp Repeater): change line 1 from GET to POST, add 'Content-Type: application/json' plus a JSON body like {\"verify\":true}, and click Send!",
    keywords: ["GET = Postcard", "POST = Sealed Envelope", "JSON Body"],
    nodeA: "Login Form",
    packet: "POST Sealed Body",
    nodeB: "App Server"
  },
  "url-cipher-lab": {
    learn: "Web addresses can't hold spaces or certain symbols, so browsers swap them for '%' codes (like %20 for a space). Decoding %XX just translates those codes back into normal English letters!",
    why: "Reading encoded text helps defenders spot hidden clues in web logs and catch sneaky inputs.",
    step1: "In Tab 1 (Puzzle): click 'Open ASCII Hex Lookup Table', match each %XX pair to its letter, type the decoded word, and click Check!",
    step2: "In Tab 2 (Kali Terminal): type the 'grep' command by hand to search the class log file for your decoded word and get your Flag!",
    keywords: ["%20 = Space", "ASCII Lookup", "grep = Search Logs"],
    nodeA: "Encoded Link",
    packet: "%56%45%52 → VER",
    nodeB: "Plain Text"
  },
  "header-detective": {
    learn: "Imagine a bank accidentally taping its secret vault map onto the front door! A 'debug header' is a developer test note left turned on by mistake that leaks internal server secrets.",
    why: "Attackers scan responses for debug headers to learn your internal database hosts and software versions.",
    step1: "In Tab 1 (Puzzle): read the 4 response headers and click the 1 risky debug header that leaks internal info, then pick how to fix it.",
    step2: "In Tab 2 (Burp Repeater): add the custom 'X-Audit-Class' header line right under Host and click Send to get your Flag!",
    keywords: ["No Debug Leaks", "Hide Internal Info", "Burp Header Edit"],
    nodeA: "Web Server",
    packet: "Remove Debug Leak!",
    nodeB: "Safe Response"
  },
  "kali-perm-audit": {
    learn: "Think of 'chmod 600' like putting a padlock on your personal diary so ONLY you (the owner) can read and write it—nobody else on the computer can peek inside!",
    why: "Leaving private SSH keys or password files open (like 777 or 644) lets other accounts on the machine steal them.",
    step1: "In Tab 1 (Puzzle): inspect the file permissions and choose 'chmod 600' (owner read+write only) to lock down the private key.",
    step2: "In Tab 2 (Kali Terminal): type 'chmod 600 id_rsa_....key' by hand and press Enter to lock the file and earn your Flag!",
    keywords: ["600 = Owner Only", "777 = Wide Open Risk", "Linux Lock"],
    nodeA: "Private Key",
    packet: "chmod 600 🔒",
    nodeB: "Owner Only"
  },
  "rbac-matrix": {
    learn: "Think of RBAC (Role-Based Access Control) like a hotel: anyone can enter the lobby (Public), only guests can open their own room (User), and only the manager has the master key (Admin)!",
    why: "Forgetting to lock an Admin page behind an Admin role check lets regular users trigger dangerous system actions.",
    step1: "In Tab 1 (Puzzle): match each of the 3 routes to the right access level (Public, Authenticated User, or Admin Only) and click Test!",
    step2: "In Tab 2 (Kali Terminal): type 'ss -tulnp' by hand to inspect open listening ports on the server and reveal your Flag!",
    keywords: ["Public vs User vs Admin", "Least Privilege", "ss = Open Ports"],
    nodeA: "Visitor / User",
    packet: "Check Role Badge",
    nodeB: "Locked Route"
  },
  "encoding-context": {
    learn: "If a website echoes your typed text directly as HTML, hackers can sneak in fake code (XSS). Output encoding turns '<' into harmless plain text so the browser shows words—NEVER runnable code!",
    why: "Stopping XSS protects users from having their accounts hijacked inside their own web browser.",
    step1: "In Tab 1 (Puzzle): type a test tag like <h1>Hi</h1> in Panel 1 to watch safe escaping work, then select 'textContent / HTML encoding'.",
    step2: "In Tab 2 (Hands-On Tool): complete the short command or packet check by hand to collect your live Flag!",
    keywords: ["XSS = Sneaky Script", "textContent = Safe", "< becomes Text"],
    nodeA: "Typed Input",
    packet: "Escape <tag> Safely",
    nodeB: "Safe Webpage"
  },
  "cookie-architect": {
    learn: "A Cookie is like your digital wristband at a concert so the site remembers you're logged in. Adding 'HttpOnly' hides it from scripts, and 'Secure' means it only travels over encrypted HTTPS!",
    why: "Unprotected login cookies can be stolen in seconds on public Wi-Fi or through a browser script bug.",
    step1: "In Tab 1 (Puzzle): turn on the protective cookie flags (HttpOnly, Secure, SameSite) so the wristband can't be stolen, then verify!",
    step2: "In Tab 2 (Hands-On Tool): complete the hands-on verification step by hand to reveal your live Flag!",
    keywords: ["Cookie = Wristband", "HttpOnly = No JS", "Secure = HTTPS Only"],
    nodeA: "Login Session",
    packet: "HttpOnly + Secure",
    nodeB: "Safe Browser"
  },
  "idor-code-review": {
    learn: "Imagine changing your hotel receipt number from #101 to #102 and the desk hands you someone else's bill without checking your ID! That's IDOR—the server must always verify YOU own that record.",
    why: "IDOR is one of the most common real-world bug bounty findings because developers forget a single ownership check.",
    step1: "In Tab 1 (Puzzle): click the buggy code line that fetches a record without checking the logged-in owner, then pick the ownership fix.",
    step2: "In Tab 2 (Hands-On Tool): complete the Tab 2 verification step by hand to generate your live Flag!",
    keywords: ["IDOR = Wrong Owner", "Check user.id", "Backend Guard"],
    nodeA: "Request /order/102",
    packet: "Does User Own #102?",
    nodeB: "Protected Record"
  },
  "sql-param-lab": {
    learn: "Gluing user text straight into a database command lets attackers rewrite the command (SQL Injection). A Prepared Statement ('?') puts user input in a locked box so the database treats it strictly as plain text!",
    why: "One unparameterized search box can expose an entire company database—using '?' stops SQL Injection completely.",
    step1: "In Tab 1 (Puzzle): compare the 3 code options and pick the true Prepared Statement using '?' parameter binding.",
    step2: "In Tab 2 (Hands-On Tool): type the verification step by hand to collect your live Flag!",
    keywords: ["'?' = Locked Input Box", "Data ≠ Command", "Stop SQLi"],
    nodeA: "Search Box",
    packet: "WHERE email = ? 🔒",
    nodeB: "Safe Database"
  },
  "jwt-claim-auditor": {
    learn: "A JWT (JSON Web Token) is like a stamped VIP passport. If a server accepts 'alg: none' (no stamp/signature!), anyone can edit the text to say 'role: admin' and walk right in!",
    why: "APIs rely on JWT signatures to prove identity—servers must ALWAYS verify the cryptographic signature.",
    step1: "In Tab 1 (Puzzle): spot the missing signature ('alg: none') on the token and pick the rule that rejects unsigned tokens.",
    step2: "In Tab 2 (Hands-On Tool): complete the Tab 2 verification step by hand to reveal your live Flag!",
    keywords: ["JWT = Stamped Passport", "Reject alg: none", "Verify Signature"],
    nodeA: "API Passport",
    packet: "Check Stamp / Sig",
    nodeB: "API Gateway"
  },
  "cors-csp-hardener": {
    learn: "Think of CORS like the guest list at a private club: only trusted websites on your exact allowlist are allowed to read private API data from a logged-in user's browser!",
    why: "Letting any random website read authenticated responses lets malicious tabs silently copy a user's private info.",
    step1: "In Tab 1 (Puzzle): pick the strict allowlist policy instead of reflecting every unknown origin.",
    step2: "In Tab 2 (Hands-On Tool): complete the Tab 2 verification step by hand to get your live Flag!",
    keywords: ["CORS = Guest List", "Strict Allowlist", "Block Untrusted Sites"],
    nodeA: "Other Website",
    packet: "On Guest List?",
    nodeB: "Private API"
  },
  "phishing-spotter": {
    learn: "Scammers send fake urgent emails using lookalike spellings (like 'kratiuz' instead of 'kratius') hoping you panic and click. Always inspect the real domain and never click suspicious links!",
    why: "Over 80% of real-world cyber breaches start with a single convincing phishing email.",
    step1: "In Tab 1 (Puzzle): click the fake lookalike domain or spoofed Reply-To line in the email, then choose 'Report & Quarantine'.",
    step2: "In Tab 2 (Hands-On Tool): complete the verification check by hand to earn your live Flag!",
    keywords: ["Lookalike Spelling", "Urgency Trap", "Report & Quarantine"],
    nodeA: "Fake Email",
    packet: "kratiuz.ru 🚨",
    nodeB: "Quarantined!"
  },
  "packet-inspector": {
    learn: "Plain HTTP (port 80) is like shouting your password across a crowded coffee shop—anyone nearby can hear it! HTTPS (TLS) whispers it through a locked tunnel so nobody on Wi-Fi can sniff it.",
    why: "Network analysts inspect packet captures (like Wireshark) to catch unencrypted passwords leaking on the wire.",
    step1: "In Tab 1 (Puzzle): click the unsafe cleartext HTTP frame in the packet list, then choose 'Enforce HTTPS (TLS 1.3) + HSTS'.",
    step2: "In Tab 2 (Hands-On Tool): complete the Tab 2 verification step by hand to earn your live Flag!",
    keywords: ["HTTP = Shouting", "HTTPS = Locked Tunnel", "Wireshark Audit"],
    nodeA: "Wi-Fi Traffic",
    packet: "Lock With HTTPS 🔒",
    nodeB: "Encrypted Wire"
  },
  "firewall-builder": {
    learn: "A Firewall is the security guard at your building's doors: keep the front web door (Port 443) open for visitors, but lock the database room (5432) and admin door (22) to trusted staff only!",
    why: "Leaving databases or SSH open to the whole internet (0.0.0.0/0) attracts nonstop automated bots within minutes.",
    step1: "In Tab 1 (Puzzle): set Port 443 to Public, Port 5432 to Internal Subnet Only, and Port 22 to VPN/Bastion Only, then click Deploy!",
    step2: "In Tab 2 (Hands-On Tool): run the verification check by hand to generate your live Flag!",
    keywords: ["443 = Front Door", "5432 & 22 = Staff Only", "Firewall Guard"],
    nodeA: "Internet Traffic",
    packet: "443 ✓ | 5432/22 🔒",
    nodeB: "Protected Server"
  }
};

const LV_DURATION = 36; // 36 seconds (4 relaxed 9-second slides — voice synced to every slide!)
let lvPlaying = false;
let lvTime = 0;
let lvLastTs = 0;
let lvRafId = null;
let lvVoiceMuted = false;
let lvLastSpokenSlide = -1;

function speakLessonSlideAudio(slideIdx) {
  if (lvVoiceMuted || slideIdx === lvLastSpokenSlide) return;
  lvLastSpokenSlide = slideIdx;
  const m = getMission();
  const audioMap = {
    "phishing-spotter": "mech_header-detective",
    "packet-inspector": "mech_header-hunt",
    "firewall-builder": "mech_rbac-matrix"
  };
  const slideClips = [
    audioMap[m.mechanic] || `mech_${m.mechanic}`,
    "assist_guide",
    "demo_4",
    "demo_5"
  ];
  const clipKey = slideClips[slideIdx] || slideClips[0];
  playNeuralClip(clipKey, `Class #${m.code}: ${m.shortTitle}`, true);
}

function getLessonGuideData(m) {
  const base = LESSON_NOTES_BY_MECHANIC[m.mechanic] || LESSON_NOTES_BY_MECHANIC["header-hunt"];
  const isBurp = m.toolKind === "burp";
  return {
    ...base,
    toolName: isBurp ? "Burp Suite Repeater" : "Kali Linux Terminal",
    scenes: [
      {
        pill: "Slide 1 / 4 • Explained Simply",
        caption: `💡 ${base.learn}`
      },
      {
        pill: "Slide 2 / 4 • Step 1 (Tab 1 Puzzle)",
        caption: `① ${base.step1}`
      },
      {
        pill: `Slide 3 / 4 • Step 2 (Tab 2 ${isBurp ? "Burp Repeater" : "Kali CLI"})`,
        caption: `② ${base.step2}`
      },
      {
        pill: "Slide 4 / 4 • Step 3 (Verify Flag)",
        caption: `③ Copy or type the live KSL-${m.code}-... Flag into the bottom FLAG bar and tap Verify Flag to earn +60 XP & unlock Class #${String(Math.min(500, m.num + 1)).padStart(3, "0")}!`
      }
    ]
  };
}

function drawRoundedBox(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function drawLessonVideoFrame(t) {
  const canvas = document.getElementById("lesson-video-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const m = getMission();
  const guide = getLessonGuideData(m);
  const sceneIdx = Math.min(3, Math.floor(t / 9));
  const localP = (t % 9) / 9; // 0..1 within current 9s slide

  // Background gradient + subtle cyber grid
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#04091a");
  bg.addColorStop(1, "#0d1633");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(34, 211, 238, 0.06)";
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 32) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
  }
  for (let gy = 0; gy < H; gy += 32) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
  }

  // Top-right class title tag
  ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
  ctx.font = "bold 13px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(`CLASS #${m.code} • ${(m.level || "Beginner").toUpperCase()}`, W - 20, 28);
  ctx.textAlign = "left";

  // SCENE 1: THE BIG IDEA (Animated Client -> Packet -> Server Diagram + Plain-English Explanation!)
  if (sceneIdx === 0) {
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 19px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(m.shortTitle, W / 2, 62);

    // Left Node
    drawRoundedBox(ctx, 48, 86, 158, 96, 14, "#0f172a", "#38bdf8");
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 14px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(guide.nodeA, 127, 128);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px Consolas, monospace";
    ctx.fillText("1. Starting Point", 127, 152);

    // Right Node
    drawRoundedBox(ctx, 434, 86, 158, 96, 14, "#0f172a", "#10b981");
    ctx.fillStyle = "#34d399";
    ctx.font = "bold 14px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(guide.nodeB, 513, 128);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px Consolas, monospace";
    ctx.fillText("2. Security Goal", 513, 152);

    // Connection line
    ctx.strokeStyle = "rgba(168, 85, 247, 0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(206, 134);
    ctx.lineTo(434, 134);
    ctx.stroke();

    // Moving Packet Pill
    const px = 228 + ((localP * 1.4) % 1) * 184;
    drawRoundedBox(ctx, px - 72, 114, 144, 40, 10, "#1e1248", "#fbbf24");
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 12px Consolas, monospace";
    ctx.fillText(guide.packet, px, 139);

    // Plain-English Explanation Card inside Video!
    drawRoundedBox(ctx, 48, 206, 544, 122, 12, "rgba(16, 11, 38, 0.94)", "rgba(168, 85, 247, 0.5)");
    ctx.textAlign = "left";
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("💡 SIMPLE EXPLANATION (IN PLAIN ENGLISH):", 68, 232);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "13px 'Segoe UI', system-ui, sans-serif";
    const words = guide.learn.split(" ");
    let line1 = "", line2 = "", line3 = "";
    words.forEach((w) => {
      if ((line1 + " " + w).trim().length <= 66) line1 = (line1 + " " + w).trim();
      else if ((line2 + " " + w).trim().length <= 66) line2 = (line2 + " " + w).trim();
      else line3 = (line3 + " " + w).trim();
    });
    ctx.fillText(line1, 68, 260);
    if (line2) ctx.fillText(line2, 68, 282);
    if (line3) ctx.fillText(line3, 68, 304);
  }

  // SCENE 2: TAB 1 PUZZLE GUIDE (Specific Step-By-Step Instructions for THIS Class!)
  if (sceneIdx === 1) {
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 18px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`STEP 1: HOW TO SOLVE TAB 1 (${MECHANIC_LABELS[m.mechanic]})`, W / 2, 62);

    drawRoundedBox(ctx, 44, 86, 552, 232, 12, "#0f172a", "#38bdf8");
    ctx.textAlign = "left";
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("WHAT TO DO IN TAB 1 (1. PUZZLE):", 66, 116);

    const stepWords = guide.step1.split(" ");
    let s1 = "", s2 = "", s3 = "";
    stepWords.forEach((w) => {
      if ((s1 + " " + w).trim().length <= 68) s1 = (s1 + " " + w).trim();
      else if ((s2 + " " + w).trim().length <= 68) s2 = (s2 + " " + w).trim();
      else s3 = (s3 + " " + w).trim();
    });
    ctx.fillStyle = "#f8fafc";
    ctx.font = "14px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("① " + s1, 66, 148);
    if (s2) ctx.fillText("    " + s2, 66, 172);
    if (s3) ctx.fillText("    " + s3, 66, 196);

    drawRoundedBox(ctx, 66, 222, 508, 74, 10, "rgba(16, 185, 129, 0.14)", "#10b981");
    ctx.fillStyle = "#34d399";
    ctx.font = "bold 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("② WHY THIS MATTERS IN REAL LIFE:", 84, 248);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "12px 'Segoe UI', system-ui, sans-serif";
    const whyShort = guide.why.length > 76 ? guide.why.slice(0, 74) + "..." : guide.why;
    ctx.fillText(whyShort, 84, 274);
  }

  // SCENE 3: TAB 2 HANDS-ON TOOL (Exact Command / Packet Pattern Explained!)
  if (sceneIdx === 2) {
    const isBurp = m.toolKind === "burp";
    const modeIdx = (m.num - 1) % 6;
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 18px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`STEP 2: TAB 2 (${m.challengeMode.toUpperCase()})`, W / 2, 62);

    drawRoundedBox(ctx, 48, 86, 544, 232, 12, "#060412", isBurp ? "#f59e0b" : "#38bdf8");
    ["#ef4444", "#f59e0b", "#10b981"].forEach((col, i) => {
      ctx.beginPath(); ctx.arc(72 + i * 18, 106, 5, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
    });
    ctx.textAlign = "left";
    ctx.fillStyle = "#a5b4fc";
    ctx.font = "12px Consolas, monospace";
    ctx.fillText(isBurp ? "Burp Suite Repeater — Edit Raw HTTP Request By Hand" : "Kali Terminal — Type Command By Hand (No Paste)", 134, 110);

    const exactPatterns = [
      { cmd: `curl -I .../api/challenge/${m.num}`, tip: "'-I' fetches ONLY HTTP headers so you can read X-Kratius-Flag!" },
      { cmd: `POST /api/challenge/${m.num} + Content-Type: application/json`, tip: "Change GET → POST, add JSON header & body {\"verify\":true}, click Send!" },
      { cmd: `grep "VERIFY_${m.code}" audit_${m.code}.log`, tip: "'grep' searches the log file for your decoded VERIFY tag!" },
      { cmd: `X-Audit-Class: ${m.code}`, tip: "Add this custom header line right below Host in Burp, then click Send!" },
      { cmd: `chmod 600 id_rsa_${m.code}.key`, tip: "'600' locks the key so ONLY the owner can read/write (-rw-------)!" },
      { cmd: `ss -tulnp`, tip: "'ss -tulnp' lists all open TCP/UDP ports & listening server processes!" }
    ];
    const pat = exactPatterns[modeIdx];
    const shownLen = Math.floor(Math.min(1, localP * 1.55) * pat.cmd.length);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 14px Consolas, monospace";
    ctx.fillText((isBurp ? "> " : "kali@lab:~$ ") + pat.cmd.slice(0, shownLen) + (Math.floor(t * 4) % 2 === 0 ? "_" : ""), 72, 154);

    ctx.fillStyle = "#fde68a";
    ctx.font = "13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("💡 " + pat.tip, 72, 190);

    if (localP > 0.5) {
      drawRoundedBox(ctx, 72, 214, 496, 82, 8, "rgba(16, 185, 129, 0.14)", "#10b981");
      ctx.fillStyle = "#34d399";
      ctx.font = "bold 14px Consolas, monospace";
      ctx.fillText("HTTP/1.1 200 OK — Hands-On Check Passed!", 90, 244);
      ctx.fillStyle = "#fde68a";
      ctx.fillText(`X-Kratius-Flag: KSL-${m.code}-••••••••`, 90, 272);
    }
  }

  // SCENE 4: SUBMIT FLAG & LEVEL UP
  if (sceneIdx === 3) {
    ctx.fillStyle = "#34d399";
    ctx.font = "bold 20px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("STEP 3: VERIFY FLAG & UNLOCK NEXT CLASS!", W / 2, 74);

    // Flag bar mockup
    drawRoundedBox(ctx, 56, 124, 528, 64, 12, "#0f172a", "#22d3ee");
    drawRoundedBox(ctx, 72, 138, 355, 36, 8, "#020617", "rgba(148,163,184,0.35)");
    ctx.textAlign = "left";
    ctx.fillStyle = "#a5f3fc";
    ctx.font = "bold 14px Consolas, monospace";
    ctx.fillText(`KSL-${m.code}-••••••••`, 88, 161);

    drawRoundedBox(ctx, 442, 138, 126, 36, 8, "#22d3ee", "#22d3ee");
    ctx.textAlign = "center";
    ctx.fillStyle = "#020617";
    ctx.font = "bold 14px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Verify Flag", 505, 161);

    // Reward celebration card
    const scaleY = Math.min(1, localP * 2);
    if (scaleY > 0.1) {
      drawRoundedBox(ctx, 130, 212, 380, 92, 14, "rgba(16, 185, 129, 0.16)", "#fbbf24");
      ctx.fillStyle = "#fde68a";
      ctx.font = "bold 18px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText("🎉 +60 XP EARNED!", W / 2, 248);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "13px 'Segoe UI', system-ui, sans-serif";
      const nextMsg = (!isLoggedIn() && m.num === 1)
        ? "Sign Up Free After Class #001 to Unlock #002–#500!"
        : `Class #${String(Math.min(500, m.num + 1)).padStart(3, "0")} Unlocked — You're Ready!`;
      ctx.fillText(nextMsg, W / 2, 278);
    }
  }

  // Bottom subtle progress line inside canvas
  ctx.fillStyle = "rgba(148, 163, 184, 0.2)";
  ctx.fillRect(0, H - 5, W, 5);
  ctx.fillStyle = "#22d3ee";
  ctx.fillRect(0, H - 5, (t / LV_DURATION) * W, 5);

  // Sync Scene Pill, Captions, Timecode, and Scrubber
  const scenePill = document.getElementById("lv-scene-pill");
  const capBar = document.getElementById("lv-caption-bar");
  const timeEl = document.getElementById("lv-time");
  const scrub = document.getElementById("lv-scrubber");
  if (scenePill) scenePill.textContent = guide.scenes[sceneIdx].pill;
  if (capBar) capBar.textContent = guide.scenes[sceneIdx].caption;
  if (timeEl) timeEl.textContent = `0:${String(Math.floor(t)).padStart(2, "0")} / 0:${LV_DURATION}`;
  if (scrub) scrub.value = String(Math.round(t * 10));
}

function lvTick(ts) {
  if (!lvPlaying) return;
  if (!lvLastTs) lvLastTs = ts;
  const dt = Math.min(0.25, (ts - lvLastTs) / 1000);
  lvLastTs = ts;

  const curSlide = Math.min(3, Math.floor(lvTime / 9));
  const slideEnd = (curSlide + 1) * 9 - 0.05;
  const voiceStillTalking = Boolean(!lvVoiceMuted && activeNeuralAudio && !activeNeuralAudio.paused && !activeNeuralAudio.ended);

  // Never cut off the voice mid-sentence! Wait at the end of the current slide until the voice finishes speaking.
  if (voiceStillTalking && lvTime + dt >= slideEnd) {
    lvTime = slideEnd;
  } else {
    lvTime += dt;
  }

  if (lvTime >= LV_DURATION) {
    lvTime = LV_DURATION;
    drawLessonVideoFrame(lvTime);
    stopLessonVideo(false);
    const playBtn = document.getElementById("lv-play-btn");
    if (playBtn) playBtn.textContent = "↺ Replay";
    const big = document.getElementById("lv-big-play");
    if (big) {
      big.classList.remove("hidden");
      const sm = big.querySelector("small");
      if (sm) sm.textContent = "Replay Simple Video";
    }
    return;
  }
  drawLessonVideoFrame(lvTime);
  const activeSlide = Math.min(3, Math.floor(lvTime / 9));
  if (activeSlide !== lvLastSpokenSlide) {
    speakLessonSlideAudio(activeSlide);
  }
  lvRafId = requestAnimationFrame(lvTick);
}

function playLessonVideo() {
  if (lvTime >= LV_DURATION - 0.1) lvTime = 0;
  lvPlaying = true;
  lvLastTs = 0;
  lvLastSpokenSlide = -1;
  const big = document.getElementById("lv-big-play");
  if (big) big.classList.add("hidden");
  const playBtn = document.getElementById("lv-play-btn");
  if (playBtn) playBtn.textContent = "⏸ Pause";
  speakLessonSlideAudio(Math.min(3, Math.floor(lvTime / 9)));
  lvRafId = requestAnimationFrame(lvTick);
}

function stopLessonVideo(stopAudioToo = true) {
  lvPlaying = false;
  if (lvRafId) {
    cancelAnimationFrame(lvRafId);
    lvRafId = null;
  }
  if (stopAudioToo) stopNeuralAudio();
  const playBtn = document.getElementById("lv-play-btn");
  if (playBtn) playBtn.textContent = "▶ Play";
  const big = document.getElementById("lv-big-play");
  if (big) big.classList.remove("hidden");
}

function openLessonGuideModal() {
  const m = getMission();
  const guide = getLessonGuideData(m);
  const badge = document.getElementById("lg-badge");
  const title = document.getElementById("lg-title");
  const learn = document.getElementById("lg-note-learn");
  const why = document.getElementById("lg-note-why");
  const stepsList = document.getElementById("lg-steps-list");
  const kwBox = document.getElementById("lg-keywords");

  if (badge) badge.textContent = `Class #${m.code} • ${m.level || "Beginner"} • 24s Simple Guide`;
  if (title) title.textContent = `${m.shortTitle} — Quick Notes & Video`;
  if (learn) learn.textContent = guide.learn;
  if (why) why.textContent = guide.why;

  if (stepsList) {
    stepsList.innerHTML = "";
    [
      guide.step1,
      guide.step2,
      `Enter the live KSL-${m.code}-... flag in the bottom dock and click Verify Flag to earn +60 XP!`
    ].forEach((txt) => {
      const li = document.createElement("li");
      li.textContent = txt;
      stepsList.appendChild(li);
    });
  }

  if (kwBox) {
    kwBox.innerHTML = "";
    guide.keywords.forEach((kw) => {
      const span = document.createElement("span");
      span.className = "cyber-chip subtle";
      span.textContent = `🔑 ${kw}`;
      kwBox.appendChild(span);
    });
  }

  lvTime = 0;
  stopLessonVideo(true);
  const big = document.getElementById("lv-big-play");
  if (big) {
    const sm = big.querySelector("small");
    if (sm) sm.textContent = "Watch 24s Simple Video";
  }
  drawLessonVideoFrame(0);
  const modal = document.getElementById("lesson-guide-modal");
  if (modal) modal.classList.add("show");
}

function closeLessonGuideModal() {
  stopLessonVideo(true);
  const modal = document.getElementById("lesson-guide-modal");
  if (modal) modal.classList.remove("show");
}

onEl("open-lesson-guide-btn", "click", openLessonGuideModal);
onEl("close-lesson-guide-btn", "click", closeLessonGuideModal);
onEl("lg-start-btn", "click", closeLessonGuideModal);
onEl("lv-big-play", "click", (e) => { e.stopPropagation(); playLessonVideo(); });
onEl("lv-screen-wrap", "click", () => { if (lvPlaying) stopLessonVideo(true); else playLessonVideo(); });
onEl("lv-play-btn", "click", () => { if (lvPlaying) stopLessonVideo(true); else playLessonVideo(); });
onEl("lv-prev-btn", "click", () => {
  stopLessonVideo(true);
  const curSlide = Math.min(3, Math.floor(lvTime / 9));
  const targetSlide = Math.max(0, curSlide - 1);
  lvTime = targetSlide * 9 + 0.2;
  lvLastSpokenSlide = -1;
  drawLessonVideoFrame(lvTime);
  speakLessonSlideAudio(targetSlide);
});
onEl("lv-next-btn", "click", () => {
  stopLessonVideo(true);
  const curSlide = Math.min(3, Math.floor(lvTime / 9));
  const targetSlide = Math.min(3, curSlide + 1);
  lvTime = targetSlide * 9 + 0.2;
  lvLastSpokenSlide = -1;
  drawLessonVideoFrame(lvTime);
  speakLessonSlideAudio(targetSlide);
});
onEl("lv-scrubber", "input", (e) => {
  lvTime = Number(e.target.value) / 10;
  drawLessonVideoFrame(lvTime);
});
onEl("lv-mute-btn", "click", () => {
  lvVoiceMuted = !lvVoiceMuted;
  const mb = document.getElementById("lv-mute-btn");
  if (mb) mb.textContent = lvVoiceMuted ? "🔇" : "🔊";
  if (lvVoiceMuted) stopNeuralAudio();
});

// 16. Daily Motivation Phone Notifications, Fun Class #4-#5 Break Check-In & 5 Daily Salah Prayer Reminders
const VIBE_PREFS_KEY = "kratius_vibe_notifs_v17";
const SALAH_CACHE_KEY = "kratius_salah_cache_v17";
const SALAH_FIRED_KEY = "kratius_salah_fired_v17";
const LAST_NUDGE_KEY = "kratius_last_nudge_ts_v17";

function detectDefaultCityCountry() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const map = {
      "Africa/Lagos": { city: "Lagos", country: "Nigeria" },
      "Africa/Abuja": { city: "Abuja", country: "Nigeria" },
      "Africa/Cairo": { city: "Cairo", country: "Egypt" },
      "Africa/Accra": { city: "Accra", country: "Ghana" },
      "Africa/Nairobi": { city: "Nairobi", country: "Kenya" },
      "Africa/Johannesburg": { city: "Johannesburg", country: "South Africa" },
      "Europe/London": { city: "London", country: "United Kingdom" },
      "Europe/Paris": { city: "Paris", country: "France" },
      "Europe/Berlin": { city: "Berlin", country: "Germany" },
      "Asia/Riyadh": { city: "Riyadh", country: "Saudi Arabia" },
      "Asia/Dubai": { city: "Dubai", country: "United Arab Emirates" },
      "Asia/Karachi": { city: "Karachi", country: "Pakistan" },
      "Asia/Jakarta": { city: "Jakarta", country: "Indonesia" },
      "Asia/Kuala_Lumpur": { city: "Kuala Lumpur", country: "Malaysia" },
      "Asia/Istanbul": { city: "Istanbul", country: "Turkey" },
      "America/New_York": { city: "New York", country: "United States" },
      "America/Chicago": { city: "Chicago", country: "United States" },
      "America/Toronto": { city: "Toronto", country: "Canada" }
    };
    if (map[tz]) return map[tz];
    if (tz.includes("/")) {
      const parts = tz.split("/");
      return { city: parts[parts.length - 1].replace(/_/g, " "), country: parts[0] };
    }
  } catch (_) {}
  return { city: "Lagos", country: "Nigeria" };
}

function loadVibePrefs() {
  const defLoc = detectDefaultCityCountry();
  try {
    const raw = JSON.parse(localStorage.getItem(VIBE_PREFS_KEY) || "null");
    if (raw) return { vibe: "none", city: defLoc.city, country: defLoc.country, notifsEnabled: false, prompted: false, ...raw };
  } catch (_) {}
  return { vibe: "none", city: defLoc.city, country: defLoc.country, notifsEnabled: false, prompted: false };
}

function saveVibePrefs(obj) {
  localStorage.setItem(VIBE_PREFS_KEY, JSON.stringify(obj));
}

async function requestKratiusNotifPermission() {
  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch (_) {
    return "denied";
  }
}

function showInAppNotifToast(title, body) {
  let toast = document.getElementById("kratius-notif-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "kratius-notif-toast";
    toast.style.cssText =
      "position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:99999;max-width:420px;width:92%;" +
      "background:linear-gradient(135deg,#0f172a,#1e293b);border:1.5px solid #22d3ee;border-radius:14px;" +
      "padding:0.78rem 1rem;box-shadow:0 16px 40px rgba(0,0,0,0.65);color:#f8fafc;cursor:pointer;" +
      "transition:opacity 0.25s ease,transform 0.25s ease;";
    toast.addEventListener("click", () => toast.remove());
    document.body.appendChild(toast);
  }
  toast.innerHTML = "";
  const strong = document.createElement("strong");
  strong.style.cssText = "display:block;font-size:0.84rem;color:#22d3ee;margin-bottom:0.2rem;";
  strong.textContent = title;
  const p = document.createElement("div");
  p.style.cssText = "font-size:0.78rem;color:#e2e8f0;line-height:1.4;";
  p.textContent = body;
  toast.appendChild(strong);
  toast.appendChild(p);
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => {
    if (toast && toast.parentNode) toast.remove();
  }, 5500);
}

async function sendKratiusNotification(title, body, tag = "kratius-study") {
  // Always show a sleek top-of-screen banner immediately so user sees instant confirmation even if OS Focus Assist/DND is on!
  showInAppNotifToast(title, body);
  playUiChime("step");

  if (!("Notification" in window) || Notification.permission !== "granted") return false;
  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.active && reg.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: "icon.svg",
          badge: "icon.svg",
          tag,
          renotify: true
        });
        return true;
      }
    }
  } catch (_) {}
  try {
    new Notification(title, { body, icon: "icon.svg", tag });
    return true;
  } catch (_) {
    return false;
  }
}

async function fetchTodaySalahTimes(city, country) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const cacheKey = `${todayKey}|${city.toLowerCase()}|${country.toLowerCase()}`;
  try {
    const cached = JSON.parse(localStorage.getItem(SALAH_CACHE_KEY) || "null");
    if (cached && cached.key === cacheKey && cached.timings) return cached.timings;
  } catch (_) {}
  try {
    const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=2`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const t = json && json.data && json.data.timings;
    if (!t) return null;
    const clean = {
      Fajr: String(t.Fajr || "").slice(0, 5),
      Dhuhr: String(t.Dhuhr || "").slice(0, 5),
      Asr: String(t.Asr || "").slice(0, 5),
      Maghrib: String(t.Maghrib || "").slice(0, 5),
      Isha: String(t.Isha || "").slice(0, 5)
    };
    localStorage.setItem(SALAH_CACHE_KEY, JSON.stringify({ key: cacheKey, timings: clean }));
    return clean;
  } catch (_) {
    return null;
  }
}

function getMotivationCopy(vibe) {
  const cur = getMission();
  if (vibe === "muslim") {
    return {
      title: "🚀 Keep Your Cyber Streak Going!",
      body: `Bismillah! Ready for 5 minutes on Class #${cur.code} (${cur.shortTitle})? Small consistent steps build mastery!`
    };
  }
  if (vibe === "christian") {
    return {
      title: "✨ Keep Shining & Growing!",
      body: `You're doing awesome! Jump back into Class #${cur.code} (${cur.shortTitle}) for a quick 5-minute cyber win!`
    };
  }
  return {
    title: "⚡ Kratius Security Lab — Your Next Flag Awaits!",
    body: `Come back for 5 minutes on Class #${cur.code} (${cur.shortTitle}) and keep your daily cybersecurity streak alive!`
  };
}

let awayNudgeTimer = null;
document.addEventListener("visibilitychange", () => {
  const prefs = loadVibePrefs();
  if (!prefs.notifsEnabled || !("Notification" in window) || Notification.permission !== "granted") return;

  if (document.visibilityState === "hidden") {
    if (awayNudgeTimer) clearTimeout(awayNudgeTimer);
    // Gentle motivation popup if learner leaves the app open in the background while using other apps (throttled to max once every 4 hours)
    awayNudgeTimer = setTimeout(() => {
      const last = Number(localStorage.getItem(LAST_NUDGE_KEY) || "0");
      if (Date.now() - last < 4 * 60 * 60 * 1000) return;
      const copy = getMotivationCopy(prefs.vibe);
      sendKratiusNotification(copy.title, copy.body, "kratius-daily-nudge");
      localStorage.setItem(LAST_NUDGE_KEY, String(Date.now()));
    }, 15 * 60 * 1000);
  } else if (awayNudgeTimer) {
    clearTimeout(awayNudgeTimer);
    awayNudgeTimer = null;
  }
});

async function checkSalahPrayerReminders() {
  const prefs = loadVibePrefs();
  if (prefs.vibe !== "muslim" || !prefs.city || !prefs.country) return;
  const timings = await fetchTodaySalahTimes(prefs.city, prefs.country);
  if (!timings) return;

  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const todayKey = now.toISOString().slice(0, 10);
  let fired = {};
  try { fired = JSON.parse(localStorage.getItem(SALAH_FIRED_KEY) || "{}"); } catch (_) {}
  if (fired.date !== todayKey) fired = { date: todayKey };

  for (const prayer of ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]) {
    if (timings[prayer] === hhmm && !fired[prayer]) {
      fired[prayer] = true;
      localStorage.setItem(SALAH_FIRED_KEY, JSON.stringify(fired));
      const msg = `🕌 Time for ${prayer} Prayer (${timings[prayer]} — ${prefs.city})! Take a peaceful break for Salah; your Kratius progress is safely saved.`;
      pushAIMessage(msg, "event");
      if (prefs.notifsEnabled) {
        sendKratiusNotification(`🕌 Time for ${prayer} Prayer`, `Pause for Salah (${timings[prayer]}, ${prefs.city}). Your Kratius Security Lab progress is safely saved!`, `salah-${prayer}`);
      }
    }
  }
}

setInterval(checkSalahPrayerReminders, 45000);

async function renderProfileNotifUI() {
  const prefs = loadVibePrefs();
  const sel = document.getElementById("prof-vibe-select");
  const locRow = document.getElementById("prof-salah-loc-row");
  const cityIn = document.getElementById("prof-salah-city");
  const countryIn = document.getElementById("prof-salah-country");
  const prevBox = document.getElementById("prof-salah-times-preview");
  const statusEl = document.getElementById("notif-status-text");
  const enBtn = document.getElementById("enable-notifs-btn");

  if (sel) sel.value = prefs.vibe || "none";
  if (cityIn) cityIn.value = prefs.city || "";
  if (countryIn) countryIn.value = prefs.country || "";
  if (locRow) locRow.style.display = prefs.vibe === "muslim" ? "flex" : "none";

  const perm = ("Notification" in window) ? Notification.permission : "unsupported";
  if (enBtn) {
    enBtn.textContent = (prefs.notifsEnabled && perm === "granted")
      ? "✅ Notifications Active (Click to Pause)"
      : "🔔 Enable Phone Notifications";
  }
  if (statusEl) {
    statusEl.textContent = perm === "unsupported"
      ? "Tip: Install Kratius Lab to your Home Screen for native phone notifications."
      : (prefs.notifsEnabled && perm === "granted")
        ? "Active! You'll get gentle study motivation nudges (and Salah times if selected) while Kratius Lab is loaded."
        : "Turn on notifications to get friendly study nudges when you switch to other apps.";
  }

  if (prevBox) {
    if (prefs.vibe === "muslim" && prefs.city && prefs.country) {
      prevBox.style.display = "block";
      prevBox.textContent = `Loading today's 5 Salah times for ${prefs.city}, ${prefs.country}...`;
      const t = await fetchTodaySalahTimes(prefs.city, prefs.country);
      prevBox.textContent = t
        ? `🕌 Today's 5 Salah Times (${prefs.city}):\nFajr ${t.Fajr} • Dhuhr ${t.Dhuhr} • Asr ${t.Asr} • Maghrib ${t.Maghrib} • Isha ${t.Isha}`
        : `Enter your City & Country above and click Save to load today's 5 Salah times.`;
    } else {
      prevBox.style.display = "none";
    }
  }
}

function maybePromptStudyVibe(classNum) {
  const prefs = loadVibePrefs();
  if (prefs.prompted) return;
  if (classNum !== 4 && classNum !== 5) return;
  setTimeout(() => {
    const p2 = loadVibePrefs();
    if (p2.prompted) return;
    const sel = document.getElementById("vibe-select");
    const cIn = document.getElementById("vibe-salah-city");
    const coIn = document.getElementById("vibe-salah-country");
    const sBox = document.getElementById("vibe-salah-fields");
    if (sel) sel.value = p2.vibe && p2.vibe !== "none" ? p2.vibe : "mindful";
    if (cIn) cIn.value = p2.city || "";
    if (coIn) coIn.value = p2.country || "";
    if (sBox) sBox.style.display = (sel && sel.value === "muslim") ? "block" : "none";
    const modal = document.getElementById("vibe-checkin-modal");
    if (modal) modal.classList.add("show");
  }, 1100);
}

onEl("vibe-select", "change", (e) => {
  const sBox = document.getElementById("vibe-salah-fields");
  if (sBox) sBox.style.display = e.target.value === "muslim" ? "block" : "none";
});

onEl("prof-vibe-select", "change", async (e) => {
  const prefs = loadVibePrefs();
  prefs.vibe = e.target.value;
  saveVibePrefs(prefs);
  await renderProfileNotifUI();
});

function setNotifModalFeedback(msg, isWarn = false) {
  const statusEl = document.getElementById("notif-status-text");
  if (!statusEl) return;
  statusEl.textContent = msg;
  statusEl.style.color = isWarn ? "#fbbf24" : "#34d399";
  statusEl.style.fontWeight = "600";
}

onEl("enable-notifs-btn", "click", async () => {
  const prefs = loadVibePrefs();
  if (prefs.notifsEnabled && "Notification" in window && Notification.permission === "granted") {
    prefs.notifsEnabled = false;
    saveVibePrefs(prefs);
    await renderProfileNotifUI();
    setNotifModalFeedback("🔕 Notifications paused. Click Enable anytime to resume.");
    return;
  }
  const perm = await requestKratiusNotifPermission();
  if (perm === "granted") {
    prefs.notifsEnabled = true;
    const cIn = document.getElementById("prof-salah-city");
    const coIn = document.getElementById("prof-salah-country");
    if (cIn && cIn.value.trim()) prefs.city = cIn.value.trim();
    if (coIn && coIn.value.trim()) prefs.country = coIn.value.trim();
    saveVibePrefs(prefs);
    await renderProfileNotifUI();
    setNotifModalFeedback("✅ Phone & browser notifications enabled! Test popup sent.");
    await sendKratiusNotification("🔔 Kratius Notifications Active!", "We'll send motivating nudges to keep your daily cyber streak alive!", "kratius-enabled");
    subscribeClosedAppWebPush(prefs);
    pushAIMessage("🔔 Phone notifications enabled! Kratius Mentor will keep your streak motivated.", "event");
  } else if (perm === "unsupported") {
    setNotifModalFeedback("📱 On iPhone/iPad Safari: tap Share → 'Add to Home Screen' first, then open the installed app to enable native OS notifications! (In-app reminders still work.)", true);
    showInAppNotifToast("📱 Install to Home Screen", "On iPhone/iPad, tap Share → Add to Home Screen to unlock native phone notifications!");
  } else {
    setNotifModalFeedback("⚠️ Browser notifications are blocked for this site. Click the 🔒 lock/tune icon next to the URL → set Notifications to 'Allow' → click Enable again!", true);
    showInAppNotifToast("⚠️ Notifications Blocked by Browser", "Click the 🔒 icon next to the URL bar, set Notifications → Allow, then click Enable again!");
  }
});

onEl("test-notif-btn", "click", async () => {
  const prefs = loadVibePrefs();
  const copy = getMotivationCopy(prefs.vibe);
  const perm = await requestKratiusNotifPermission();
  if (perm === "granted") {
    prefs.notifsEnabled = true;
    saveVibePrefs(prefs);
    await renderProfileNotifUI();
    await sendKratiusNotification(copy.title, copy.body, "kratius-test");
    setNotifModalFeedback("✨ Test notification sent! (If you don't see a system popup on Windows/Phone, check that Do Not Disturb / Focus Assist is off.)");
  } else if (perm === "unsupported") {
    showInAppNotifToast(copy.title, copy.body);
    setNotifModalFeedback("📱 Preview banner shown above! For OS lock-screen alerts on iPhone/iPad, add Kratius Lab to your Home Screen first.", true);
  } else {
    showInAppNotifToast(copy.title, copy.body);
    setNotifModalFeedback("⚠️ Preview banner shown above! To also get OS popups outside the browser, click 🔒 in the URL bar → Allow Notifications.", true);
  }
});

onEl("save-vibe-btn", "click", async () => {
  const prefs = loadVibePrefs();
  const sel = document.getElementById("vibe-select");
  const cIn = document.getElementById("vibe-salah-city");
  const coIn = document.getElementById("vibe-salah-country");
  const wantNotifs = document.getElementById("vibe-enable-notifs")?.checked;

  prefs.vibe = sel ? sel.value : "mindful";
  prefs.prompted = true;
  if (cIn && cIn.value.trim()) prefs.city = cIn.value.trim();
  if (coIn && coIn.value.trim()) prefs.country = coIn.value.trim();

  if (wantNotifs) {
    const perm = await requestKratiusNotifPermission();
    prefs.notifsEnabled = perm === "granted";
  }
  saveVibePrefs(prefs);
  document.getElementById("vibe-checkin-modal")?.classList.remove("show");

  if (prefs.vibe === "muslim") {
    const t = await fetchTodaySalahTimes(prefs.city, prefs.country);
    pushAIMessage(
      t
        ? `🕌 Break Buddy set! Today's Salah times (${prefs.city}): Fajr ${t.Fajr} • Dhuhr ${t.Dhuhr} • Asr ${t.Asr} • Maghrib ${t.Maghrib} • Isha ${t.Isha}.`
        : "🕌 Muslim Break Buddy saved! You can view or adjust your city anytime in ⚙ Account.",
      "event"
    );
  } else if (prefs.vibe === "christian") {
    pushAIMessage("⛪ Break Buddy set! We'll send uplifting daily encouragement to keep your cyber journey strong!", "event");
  } else {
    pushAIMessage("✨ Study Vibe saved! You can update notifications or break reminders anytime in ⚙ Account.", "event");
  }
  renderProfileNotifUI();
});

function dismissVibeModal() {
  const prefs = loadVibePrefs();
  prefs.prompted = true;
  saveVibePrefs(prefs);
  document.getElementById("vibe-checkin-modal")?.classList.remove("show");
}
onEl("close-vibe-btn", "click", dismissVibeModal);
onEl("skip-vibe-btn", "click", dismissVibeModal);

onEl("open-profile-btn", "click", () => { renderProfileNotifUI(); });
onEl("sync-progress-btn", "click", () => { renderProfileNotifUI(); });
onEl("save-profile-btn", "click", () => {
  const prefs = loadVibePrefs();
  const sel = document.getElementById("prof-vibe-select");
  const cIn = document.getElementById("prof-salah-city");
  const coIn = document.getElementById("prof-salah-country");
  if (sel) prefs.vibe = sel.value;
  if (cIn && cIn.value.trim()) prefs.city = cIn.value.trim();
  if (coIn && coIn.value.trim()) prefs.country = coIn.value.trim();
  saveVibePrefs(prefs);
  checkSalahPrayerReminders();
});

// 17. Live Global Leaderboard (Supabase RPC) + True Closed-App Web Push Subscription
const KRATIUS_VAPID_PUBLIC_KEY = "BKwAv_m7lwlKL_pGRFoM-olBnqCKR56jXuPRn-kXS7cXIKcHC0glPfE_wdVMla-iUgSJg5xhrjTVKeJlDybfIv8";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const out = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) out[i] = rawData.charCodeAt(i);
  return out;
}

async function subscribeClosedAppWebPush(prefs) {
  const cfg = getSupabaseConfig();
  const sess = getActiveSession();
  if (!cfg || !sess || !sess.sbAccessToken || !sess.sbUserId) return { ok: false, reason: "local_only" };
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return { ok: false, reason: "no_push_api" };

  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(KRATIUS_VAPID_PUBLIC_KEY)
      });
    }
    const subJson = sub.toJSON();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const res = await fetch(`${cfg.url.replace(/\/$/, "")}/rest/v1/kratius_push_subscriptions`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${sess.sbAccessToken}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates"
      },
      body: JSON.stringify({
        user_id: sess.sbUserId,
        endpoint: subJson.endpoint,
        p256dh: subJson.keys && subJson.keys.p256dh ? subJson.keys.p256dh : "",
        auth: subJson.keys && subJson.keys.auth ? subJson.keys.auth : "",
        vibe: prefs.vibe || "none",
        city: prefs.city || "",
        country: prefs.country || "",
        timezone: tz,
        updated_at: new Date().toISOString()
      })
    });
    return { ok: res.ok };
  } catch (_) {
    return { ok: false, reason: "subscribe_error" };
  }
}

async function triggerCloudTestPush() {
  const cfg = getSupabaseConfig();
  const sess = getActiveSession();
  if (!cfg || !sess || !sess.sbAccessToken) return null;
  try {
    const res = await fetch(`${cfg.url.replace(/\/$/, "")}/functions/v1/kratius-push-dispatch`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${sess.sbAccessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ action: "test" })
    });
    return await res.json();
  } catch (_) {
    return null;
  }
}

async function loadGlobalLeaderboard() {
  const el = document.getElementById("global-leaderboard-list");
  if (!el) return;
  const cfg = getSupabaseConfig();
  if (!cfg) {
    el.textContent = "Sign up with an email account to join the live Global Leaderboard!";
    return;
  }
  try {
    const res = await fetch(`${cfg.url.replace(/\/$/, "")}/rest/v1/rpc/get_kratius_leaderboard`, {
      method: "POST",
      headers: { apikey: cfg.anonKey, "Content-Type": "application/json" },
      body: "{}"
    });
    if (!res.ok) throw new Error("RPC error");
    const rows = await res.json();
    if (!rows || !rows.length) {
      el.textContent = "🏆 Be the #1 pioneer on the Global Leaderboard! Sign up with an email & solve Class #001 to claim the top spot!";
      return;
    }
    el.textContent = rows
      .map((r, i) => {
        const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;
        return `${medal} ${r.avatar || "🛡"} ${r.username} — ${r.xp} XP • ${r.solved_count || 0}/500 Solved • 🔥 ${r.streak_days || 1}d (${r.career_path || "Cyber"})`;
      })
      .join("\n");
  } catch (_) {
    el.textContent = "Could not load live rankings right now—tap Refresh Live Ranks to retry!";
  }
}

onEl("refresh-leaderboard-btn", "click", loadGlobalLeaderboard);
onEl("tab-btn-arena", "click", loadGlobalLeaderboard);
onEl("enable-notifs-btn", "click", () => {
  setTimeout(() => {
    const p = loadVibePrefs();
    if (p.notifsEnabled) subscribeClosedAppWebPush(p);
  }, 600);
});
onEl("save-vibe-btn", "click", () => {
  setTimeout(() => {
    const p = loadVibePrefs();
    if (p.notifsEnabled) subscribeClosedAppWebPush(p);
  }, 600);
});
onEl("test-notif-btn", "click", async () => {
  const p = loadVibePrefs();
  if (p.notifsEnabled) {
    await subscribeClosedAppWebPush(p);
    await triggerCloudTestPush();
  }
});

// 18. Year-Round Auto-Switching Celebration Engine (Gregorian + Hijri Islamic Calendar + DEVM8 Birthday!)
const SEASON_OVERRIDE_KEY = "kratius_season_override_v21";

function getNthWeekdayOfMonth(year, month1Based, weekday0Sun, nth) {
  const first = new Date(year, month1Based - 1, 1);
  const offset = (weekday0Sun - first.getDay() + 7) % 7;
  return 1 + offset + (nth - 1) * 7;
}

function getHijriMonthDay(now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      month: "numeric",
      day: "numeric"
    }).formatToParts(now);
    const hm = Number(parts.find((p) => p.type === "month")?.value || 0);
    const hd = Number(parts.find((p) => p.type === "day")?.value || 0);
    if (hm && hd) return { hm, hd };
  } catch (_) {}
  return { hm: 0, hd: 0 };
}

function detectCalendarSeason(now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth() + 1; // 1..12
  const d = now.getDate();      // 1..31

  // 1. September 21 — DEVM8's Birthday! (Highest priority!)
  if (m === 9 && d === 21) return "devm8_bday";

  // 2. Islamic Hijri Celebrations (Auto-calculated accurately every year!)
  const { hm, hd } = getHijriMonthDay(now);
  if (hm === 10 && hd >= 1 && hd <= 3) return "eid_fitr";       // 1–3 Shawwal (Eid al-Fitr)
  if (hm === 12 && hd >= 10 && hd <= 13) return "eid_kabir";    // 10–13 Dhul Hijjah (Eid al-Kabir / Eid al-Adha)
  if (hm === 9 && hd >= 1 && hd <= 3) return "ramadan";         // Start of Ramadan

  // 3. Major Global & National Celebrations
  if (m === 12 && d >= 10 && d <= 28) return "christmas";       // Christmas through 3 days after
  if ((m === 12 && d >= 29) || (m === 1 && d <= 5)) return "newyear";
  if (m === 2 && d === 14) return "valentines";
  if (m === 3 && d === 8) return "womens_day";
  if (m === 5 && d === 1) return "workers_day";
  if (m === 5 && d === getNthWeekdayOfMonth(y, 5, 0, 2)) return "mothers_day"; // 2nd Sunday of May
  if (m === 6 && d === getNthWeekdayOfMonth(y, 6, 0, 3)) return "fathers_day"; // 3rd Sunday of June

  // 4. Independence Day (Nigeria Oct 1 + smart timezone support for US/GH/IN/PK/KE/ZA)
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (_) { return ""; } })();
  if (m === 10 && d === 1) return "independence";
  if (m === 7 && d === 4 && /^America\//.test(tz)) return "independence";
  if (m === 3 && d === 6 && tz === "Africa/Accra") return "independence";
  if (m === 8 && d === 14 && tz === "Asia/Karachi") return "independence";
  if (m === 8 && d === 15 && tz === "Asia/Kolkata") return "independence";
  if (m === 12 && d === 12 && tz === "Africa/Nairobi") return "independence";
  if (m === 4 && d === 27 && tz === "Africa/Johannesburg") return "independence";

  return "normal";
}

function applySeasonalTheme(forcedMode = null) {
  const savedOverride = forcedMode !== null ? forcedMode : (localStorage.getItem(SEASON_OVERRIDE_KEY) || "auto");
  const mode = savedOverride === "auto" ? detectCalendarSeason() : savedOverride;

  document.body.classList.remove(
    "season-christmas",
    "season-newyear",
    "season-eid",
    "season-birthday",
    "season-festive",
    "season-independence"
  );
  const banner = document.getElementById("season-banner");
  const bText = document.getElementById("season-banner-text");
  const fx = document.getElementById("season-fx-layer");
  if (fx) fx.innerHTML = "";

  const yr = new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear();
  const THEMES = {
    devm8_bday: {
      cls: "season-birthday",
      msg: "🎂 It's DEVM8's Birthday! Happy Birthday to Our Dev! 🎉👑✨ Wishing DEVM8 an awesome year ahead!",
      icons: ["🎂", "🎉", "🎈", "👑", "✨"]
    },
    christmas: {
      cls: "season-christmas",
      msg: "🎄 Season's Greetings & Merry Christmas from Kratius Security Lab! Keep building your cyber superpowers this holiday! ❄️✨",
      icons: ["❄️", "✨", "❄️", "🎄", "⭐"]
    },
    newyear: {
      cls: "season-newyear",
      msg: `🎆 Happy New Year ${yr} from Kratius Security Lab! Fresh year, new skills—let's conquer 500 cyber classes together! 🥂🚀`,
      icons: ["✨", "🎆", "⭐", "🎉", "💫"]
    },
    eid_fitr: {
      cls: "season-eid",
      msg: "🌙 Eid Mubarak! Wishing you joy, peace & endless blessings this Eid al-Fitr from Kratius Security Lab! ✨🕌",
      icons: ["🌙", "✨", "⭐", "🕌", "💫"]
    },
    eid_kabir: {
      cls: "season-eid",
      msg: "🕌 Eid Mubarak! Happy Eid al-Kabir (Eid al-Adha) from Kratius Security Lab—wishing you peace & abundant blessings! 🌙✨",
      icons: ["🕌", "🌙", "✨", "⭐", "💚"]
    },
    ramadan: {
      cls: "season-eid",
      msg: "🌙 Ramadan Mubarak! Wishing you a peaceful, focused & blessed month of growth from Kratius Security Lab! ✨",
      icons: ["🌙", "✨", "⭐", "🕌", "💫"]
    },
    independence: {
      cls: "season-independence",
      msg: "🎉 Happy Independence Day! Celebrating freedom, unity & building a safer digital future together! 💚✨",
      icons: ["🎉", "✨", "⭐", "💚", "🎊"]
    },
    mothers_day: {
      cls: "season-festive",
      msg: "💐 Happy Mother's Day! Celebrating all the incredible mothers who inspire and support us every day! ❤️✨",
      icons: ["💐", "❤️", "🌸", "✨", "💖"]
    },
    fathers_day: {
      cls: "season-festive",
      msg: "👔 Happy Father's Day! Celebrating all amazing fathers and mentors around the world! 💙✨",
      icons: ["💙", "⭐", "✨", "🏆", "🎉"]
    },
    valentines: {
      cls: "season-festive",
      msg: "❤️ Happy Valentine's Day from Kratius Security Lab! Spread kindness, love & strong encryption! 💌✨",
      icons: ["❤️", "✨", "💖", "💌", "⭐"]
    },
    womens_day: {
      cls: "season-festive",
      msg: "💐 Happy International Women's Day! Celebrating women breaking barriers in cybersecurity & tech! ✨🚀",
      icons: ["💐", "✨", "💜", "⭐", "🌟"]
    },
    workers_day: {
      cls: "season-festive",
      msg: "🛠️ Happy Workers' Day! Every class you complete brings you closer to your dream cybersecurity career! 🚀✨",
      icons: ["🚀", "✨", "⭐", "⚡", "🎉"]
    }
  };

  const cfg = THEMES[mode];
  if (!cfg) {
    if (banner) banner.classList.remove("show");
    return;
  }

  document.body.classList.add(cfg.cls);
  if (bText) bText.textContent = cfg.msg;
  if (banner && !sessionStorage.getItem("ksl_season_banner_closed")) banner.classList.add("show");
  if (fx) {
    for (let i = 0; i < 16; i++) {
      const s = document.createElement("span");
      s.className = "season-flake";
      s.textContent = cfg.icons[i % cfg.icons.length];
      s.style.left = `${(i * 6.3 + 2) % 98}%`;
      s.style.animationDuration = `${7.5 + (i % 6) * 2}s`;
      s.style.animationDelay = `${(i % 7) * 1.0}s`;
      s.style.fontSize = `${0.74 + (i % 3) * 0.22}rem`;
      fx.appendChild(s);
    }
  }
}

onEl("close-season-banner-btn", "click", () => {
  sessionStorage.setItem("ksl_season_banner_closed", "1");
  document.getElementById("season-banner")?.classList.remove("show");
});

// 19. Live Admin Analytics Dashboard (Server-Verified via Supabase Edge Function)
let adminPasscodeSession = "";
let cachedAdminLearners = [];

function openAdminPanel() {
  document.getElementById("profile-modal")?.classList.remove("show");
  const modal = document.getElementById("admin-modal");
  if (modal) modal.classList.add("show");
  if (adminPasscodeSession) {
    fetchAdminStats(adminPasscodeSession);
  }
}

function renderAdminLearnersTable(filter = "") {
  const tbody = document.getElementById("admin-learners-tbody");
  if (!tbody) return;
  const q = filter.toLowerCase().trim();
  const rows = cachedAdminLearners.filter(
    (l) =>
      !q ||
      String(l.username || "").toLowerCase().includes(q) ||
      String(l.email || "").toLowerCase().includes(q) ||
      String(l.career_path || "").toLowerCase().includes(q)
  );
  tbody.innerHTML = "";
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.textContent = "No registered cloud users match that filter.";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }
  rows.forEach((l) => {
    const tr = document.createElement("tr");
    const statusText = l.email_confirmed
      ? "✅ Confirmed"
      : `⏳ Pending (Day ${Math.min(5, l.days_pending || 1)}/5)`;
    const cells = [
      `${l.avatar || "🛡"} ${l.username || "Learner"}`,
      l.email || "—",
      statusText,
      l.career_path || "Full-Stack Cyber",
      `${l.xp || 0} XP`,
      `${l.solved_count || 0} / 500`,
      `🎓 ${l.certs_count || 0}`,
      l.created_at ? new Date(l.created_at).toLocaleDateString() : "—"
    ];
    cells.forEach((val, idx) => {
      const td = document.createElement("td");
      td.textContent = val;
      if (idx === 2) td.style.color = l.email_confirmed ? "#34d399" : "#fbbf24";
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

async function fetchAdminStats(passcode) {
  const cfg = getSupabaseConfig();
  const errEl = document.getElementById("admin-auth-err");
  if (errEl) errEl.style.display = "none";
  if (!cfg || !cfg.url) return;

  try {
    const res = await fetch(`${cfg.url.replace(/\/$/, "")}/functions/v1/kratius-admin-stats`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        "Content-Type": "application/json",
        "x-admin-passcode": passcode
      },
      body: "{}"
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (errEl) {
        errEl.textContent = data.error || "Invalid Admin Passcode.";
        errEl.style.display = "block";
      }
      return;
    }

    adminPasscodeSession = passcode;
    document.getElementById("admin-auth-gate").style.display = "none";
    document.getElementById("admin-dash-body").style.display = "block";

    const s = data.summary || {};
    const kpiGrid = document.getElementById("admin-kpi-grid");
    if (kpiGrid) {
      const kpis = [
        ["Registered Users", s.totalUsers || 0],
        ["Unconfirmed", s.unconfirmedCount || 0],
        ["Active (24h)", s.active24h || 0],
        ["Classes Solved", s.totalClassesSolved || 0],
        ["Total XP Earned", s.totalXp || 0],
        ["Push Subscribers", s.pushSubscribers || 0]
      ];
      kpiGrid.innerHTML = "";
      kpis.forEach(([label, val]) => {
        const card = document.createElement("div");
        card.className = "admin-kpi-card";
        const sp = document.createElement("span");
        sp.textContent = label;
        const st = document.createElement("strong");
        st.textContent = String(val);
        card.appendChild(sp);
        card.appendChild(st);
        kpiGrid.appendChild(card);
      });
    }

    cachedAdminLearners = data.learners || [];
    renderAdminLearnersTable(document.getElementById("admin-user-search")?.value || "");

    const logsEl = document.getElementById("admin-logs-list");
    if (logsEl) {
      logsEl.innerHTML = "";
      const logs = data.logs || [];
      if (!logs.length) {
        const empty = document.createElement("div");
        empty.className = "admin-log-item";
        empty.textContent = "No activity events logged yet—signups, logins & class solves will appear here live!";
        logsEl.appendChild(empty);
      } else {
        const evIcons = { signup: "🆕 Signup", login: "🔐 Login", class_solved: "🎉 Solved", ctf_exam: "⚔️ CTF" };
        logs.forEach((ev) => {
          const item = document.createElement("div");
          item.className = "admin-log-item";
          const left = document.createElement("span");
          const extra = ev.class_code ? ` • Class #${ev.class_code}` : (ev.class_title ? ` • ${ev.class_title}` : "");
          left.textContent = `${evIcons[ev.event] || ev.event} — ${ev.display_name} (${ev.login_id})${extra} • ${ev.xp} XP`;
          const right = document.createElement("span");
          right.style.color = "var(--muted)";
          right.textContent = `${ev.device || "Web"} • ${ev.created_at ? new Date(ev.created_at).toLocaleString() : ""}`;
          item.appendChild(left);
          item.appendChild(right);
          logsEl.appendChild(item);
        });
      }
    }
  } catch (_) {
    if (errEl) {
      errEl.textContent = "Could not reach Supabase Admin API. Please try again.";
      errEl.style.display = "block";
    }
  }
}

onEl("open-admin-panel-btn", "click", openAdminPanel);
onEl("close-admin-btn", "click", () => document.getElementById("admin-modal")?.classList.remove("show"));
onEl("admin-login-form", "submit", (e) => {
  e.preventDefault();
  const pass = document.getElementById("admin-pass-input")?.value || "";
  fetchAdminStats(pass);
});
onEl("admin-refresh-btn", "click", () => {
  if (adminPasscodeSession) fetchAdminStats(adminPasscodeSession);
});
onEl("admin-user-search", "input", (e) => renderAdminLearnersTable(e.target.value));
onEl("admin-season-select", "change", (e) => {
  const mode = e.target.value || "auto";
  localStorage.setItem(SEASON_OVERRIDE_KEY, mode);
  sessionStorage.removeItem("ksl_season_banner_closed");
  applySeasonalTheme(mode);
});
const initSeasonSel = document.getElementById("admin-season-select");
if (initSeasonSel) initSeasonSel.value = localStorage.getItem(SEASON_OVERRIDE_KEY) || "auto";

// Keyboard shortcut Ctrl+Shift+A or URL ?admin=1 opens Admin Dashboard
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
    e.preventDefault();
    openAdminPanel();
  }
});
if (new URLSearchParams(window.location.search).get("admin") === "1") {
  setTimeout(openAdminPanel, 500);
}

// 20. Auto-Generated High-Res PNG Certificates (Every 10 Classes: 10, 20, 30... 500) With Official Kratius Logo
function getCertStorageKey() {
  const sess = getActiveSession();
  return sess && sess.loginId ? `kratius_certs_v23_${sess.loginId}` : "kratius_certs_v23_guest";
}

function loadEarnedCertificates() {
  try {
    const arr = JSON.parse(localStorage.getItem(getCertStorageKey()) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

function saveEarnedCertificates(arr) {
  localStorage.setItem(getCertStorageKey(), JSON.stringify(arr));
}

function getMilestoneBadgeTitle(milestone) {
  if (milestone >= 500) return "Principal Security Architect Legend";
  if (milestone >= 300) return "Grandmaster Security Specialist";
  if (milestone >= 200) return "Master Cyber Defense Architect";
  if (milestone >= 100) return "Certified Intermediate Cyber Analyst";
  if (milestone >= 50) return "Rising Cyber Defense Specialist";
  if (milestone >= 20) return "Track 1 Certified Cyber Analyst";
  return "Foundations Milestone Achiever";
}

function checkAndAwardMilestoneCertificate() {
  const solvedTotal = getSolvedCount();
  const maxMilestone = Math.floor(solvedTotal / 10) * 10;
  if (maxMilestone < 10) {
    renderCertificatesGallery();
    return null;
  }
  const existing = loadEarnedCertificates();
  let newest = null;
  const prof = loadProfile();

  for (let m = 10; m <= maxMilestone; m += 10) {
    if (!existing.some((c) => c.milestone === m)) {
      const certId = `KSL-CERT-${String(m).padStart(3, "0")}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const certObj = {
        milestone: m,
        title: `${m}-Class Cybersecurity Milestone`,
        rank: getMilestoneBadgeTitle(m),
        studentName: prof.name || "Kratius Learner",
        careerPath: prof.path || "Full-Stack Cyber",
        xp: serverState.xp || 0,
        certId,
        issuedAt: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
      };
      existing.push(certObj);
      newest = certObj;
    }
  }
  existing.sort((a, b) => b.milestone - a.milestone);
  saveEarnedCertificates(existing);
  renderCertificatesGallery();
  if (newest) {
    pushAIMessage(`🎓 NEW PNG CERTIFICATE UNLOCKED (${newest.title})! Stored in your Profile & Skills tab—tap Save PNG to download it to your phone!`, "event");
    if (isStaticHosted) saveStaticDb(loadStaticDb());
  }
  return newest;
}

function renderCertificateCanvas(certObj) {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 850;
    const ctx = canvas.getContext("2d");

    // 1. Luxury Cosmic Violet-Indigo Background matching Kratius Logo
    const bg = ctx.createLinearGradient(0, 0, 1200, 850);
    bg.addColorStop(0, "#08051a");
    bg.addColorStop(0.5, "#160d38");
    bg.addColorStop(1, "#0b1437");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 850);

    // Subtle cosmic radial aura
    const glow1 = ctx.createRadialGradient(240, 180, 20, 240, 180, 420);
    glow1.addColorStop(0, "rgba(168, 85, 247, 0.28)");
    glow1.addColorStop(1, "rgba(168, 85, 247, 0)");
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, 1200, 850);

    const glow2 = ctx.createRadialGradient(960, 680, 20, 960, 680, 420);
    glow2.addColorStop(0, "rgba(56, 189, 248, 0.24)");
    glow2.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, 1200, 850);

    // 2. Ornate Double Gold & Electric Violet Border Frame
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, 1144, 794);
    ctx.strokeStyle = "rgba(168, 85, 247, 0.75)";
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, 1116, 766);

    // Corner gold accents
    [[42, 42], [1158, 42], [42, 808], [1158, 808]].forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#fbbf24";
      ctx.fill();
    });

    const finishDrawing = (logoImg) => {
      ctx.textAlign = "center";

      // 3. Official Kratius Logo embossed at Top Center
      if (logoImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(600, 128, 56, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(logoImg, 544, 72, 112, 112);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(600, 128, 58, 0, Math.PI * 2);
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }

      ctx.fillStyle = "#fde68a";
      ctx.font = "bold 22px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText("KRATIUS SECURITY LAB  •  OPEN CYBER ACADEMY", 600, 224);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 52px Georgia, serif";
      ctx.fillText("CERTIFICATE OF ACHIEVEMENT", 600, 294);

      ctx.fillStyle = "#a5b4fc";
      ctx.font = "600 20px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText("THIS OFFICIAL CERTIFICATE IS PROUDLY PRESENTED TO", 600, 352);

      // Learner Full Name
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 56px Georgia, serif";
      ctx.fillText(certObj.studentName || "Kratius Learner", 600, 430);

      // Gold underline under name
      ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(310, 452);
      ctx.lineTo(890, 452);
      ctx.stroke();

      // Milestone Achievement Pill
      ctx.fillStyle = "#e879f9";
      ctx.font = "bold 28px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(`${certObj.milestone} HANDS-ON CYBERSECURITY CLASSES VERIFIED`, 600, 508);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "21px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(`Rank: ${certObj.rank}  •  Track: ${certObj.careerPath}`, 600, 554);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "18px Consolas, monospace";
      ctx.fillText(`Verified XP: ${certObj.xp} XP   |   Certificate ID: ${certObj.certId}`, 600, 594);

      // Bottom Handwritten Italic Signature (Musa Ahmad) & Date Row
      ctx.textAlign = "left";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(120, 718); ctx.lineTo(430, 718); ctx.stroke();

      // Authentic flowing cursive/italic signature: Musa Ahmad
      ctx.save();
      ctx.translate(132, 694);
      ctx.rotate(-0.045);
      ctx.fillStyle = "#fde68a";
      ctx.font = "italic 46px 'Brush Script MT', 'Segoe Script', 'Snell Roundhand', 'Apple Chancery', Georgia, cursive";
      ctx.fillText("Musa Ahmad", 0, 0);
      // Realistic fountain-pen underline flourish
      ctx.strokeStyle = "rgba(253, 230, 138, 0.85)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(8, 10);
      ctx.bezierCurveTo(95, 2, 175, 16, 255, 4);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "16px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText("Musa Ahmad — Founder & Lead Architect", 120, 744);

      ctx.textAlign = "right";
      ctx.beginPath(); ctx.moveTo(790, 718); ctx.lineTo(1080, 718); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 22px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(certObj.issuedAt, 1080, 700);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "16px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText("Date Issued & Verified", 1080, 744);

      resolve(canvas);
    };

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => finishDrawing(img);
    img.onerror = () => finishDrawing(null);
    img.src = "kratius-logo.jpg";
  });
}

let activeCertBlobUrl = null;
let activeCertPreviewObj = null;

async function downloadCertificatePng(certObj, openPreviewToo = true) {
  const canvas = await renderCertificateCanvas(certObj);
  activeCertPreviewObj = certObj;
  const filename = `Kratius-Certificate-${certObj.milestone}-Classes.png`;

  canvas.toBlob((blob) => {
    if (!blob) return;
    if (activeCertBlobUrl) URL.revokeObjectURL(activeCertBlobUrl);
    activeCertBlobUrl = URL.createObjectURL(blob);

    // 1. Trigger direct Blob download (works reliably on desktop & mobile Chrome!)
    const a = document.createElement("a");
    a.href = activeCertBlobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();

    // 2. Also open the Certificate Image Preview modal so mobile/iPhone users can see it & long-press to Save to Photos!
    if (openPreviewToo) {
      const imgEl = document.getElementById("cert-rendered-img");
      const titleEl = document.getElementById("cert-view-title");
      const dlLink = document.getElementById("cert-direct-dl-link");
      if (imgEl) imgEl.src = activeCertBlobUrl;
      if (titleEl) titleEl.textContent = `${certObj.title} (${certObj.studentName})`;
      if (dlLink) {
        dlLink.href = activeCertBlobUrl;
        dlLink.download = filename;
      }
      document.getElementById("cert-view-modal")?.classList.add("show");
    }
    showInAppNotifToast("📥 Certificate PNG Ready!", `${certObj.title} generated—tap Download PNG or press & hold the image to save!`);
  }, "image/png");
}

onEl("close-cert-view-btn", "click", () => {
  document.getElementById("cert-view-modal")?.classList.remove("show");
});
onEl("cert-modal-share-btn", "click", () => {
  if (activeCertPreviewObj) shareCertificatePng(activeCertPreviewObj);
});

async function shareCertificatePng(certObj) {
  const canvas = await renderCertificateCanvas(certObj);
  canvas.toBlob(async (blob) => {
    if (blob && navigator.canShare && navigator.share) {
      const file = new File([blob], `Kratius-Certificate-${certObj.milestone}-Classes.png`, { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: `Kratius Security Lab — ${certObj.title}`,
            text: `🎓 I just earned my ${certObj.milestone}-Class Cybersecurity Certificate on Kratius Security Lab!`,
            files: [file]
          });
          return;
        } catch (_) {}
      }
    }
    await downloadCertificatePng(certObj);
  }, "image/png");
}

function getCurrentCertObjectForPreview() {
  const earned = loadEarnedCertificates();
  if (earned.length) return earned[0];
  const prof = loadProfile();
  const solved = getSolvedCount();
  return {
    milestone: Math.max(10, Math.floor(solved / 10) * 10 || 10),
    title: solved >= 10 ? `${Math.floor(solved / 10) * 10}-Class Cybersecurity Milestone` : "10-Class Foundation Preview",
    rank: getMilestoneBadgeTitle(solved),
    studentName: prof.name || "Kratius Learner",
    careerPath: prof.path || "Full-Stack Cyber",
    xp: serverState.xp || 0,
    certId: "KSL-CERT-PREVIEW",
    issuedAt: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
  };
}

function renderCertificatesGallery() {
  const solvedTotal = getSolvedCount();
  const nextMilestone = (Math.floor(solvedTotal / 10) + 1) * 10;
  const intoStep = solvedTotal % 10;
  const lbl = document.getElementById("cert-next-label");
  const cnt = document.getElementById("cert-next-count");
  const fill = document.getElementById("cert-next-fill");
  if (lbl) lbl.textContent = `Next PNG Certificate: ${nextMilestone}-Class Milestone`;
  if (cnt) cnt.textContent = `${intoStep} / 10 Classes`;
  if (fill) fill.style.width = `${Math.round((intoStep / 10) * 100)}%`;

  const certs = loadEarnedCertificates();
  ["cert-gallery-grid", "profile-certs-list"].forEach((id) => {
    const box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = "";
    if (!certs.length) {
      const empty = document.createElement("div");
      empty.style.cssText = "font-size:0.75rem; color:var(--muted); grid-column:1/-1;";
      empty.textContent = `Complete Class #010 to auto-unlock your first official PNG Certificate with the Kratius logo! (${10 - Math.min(10, solvedTotal)} classes to go!)`;
      box.appendChild(empty);
      return;
    }
    certs.forEach((c) => {
      const card = document.createElement("div");
      card.className = "cert-saved-card";
      const st = document.createElement("strong");
      st.textContent = `🏆 ${c.milestone}-Class Certificate`;
      const sm = document.createElement("small");
      sm.textContent = `${c.rank} • ${c.issuedAt}`;
      const row = document.createElement("div");
      row.className = "cert-saved-actions";
      const dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.className = "neon-btn emerald";
      dlBtn.textContent = "📥 Save PNG";
      dlBtn.addEventListener("click", () => downloadCertificatePng(c));
      const shBtn = document.createElement("button");
      shBtn.type = "button";
      shBtn.className = "neon-btn secondary";
      shBtn.textContent = "📤 Share";
      shBtn.addEventListener("click", () => shareCertificatePng(c));
      row.appendChild(dlBtn);
      row.appendChild(shBtn);
      card.appendChild(st);
      card.appendChild(sm);
      card.appendChild(row);
      box.appendChild(card);
    });
  });
}

onEl("download-latest-cert-btn", "click", () => downloadCertificatePng(getCurrentCertObjectForPreview()));
onEl("share-cert-img-btn", "click", () => shareCertificatePng(getCurrentCertObjectForPreview()));
onEl("open-profile-btn", "click", renderCertificatesGallery);
onEl("sync-progress-btn", "click", renderCertificatesGallery);
onEl("tab-btn-skills", "click", renderCertificatesGallery);

// Admin 5-Day Email Reminder & Auto-Cleanup trigger
onEl("admin-lifecycle-btn", "click", async () => {
  const cfg = getSupabaseConfig();
  const stEl = document.getElementById("admin-lifecycle-status");
  if (!cfg || !adminPasscodeSession) return;
  if (stEl) {
    stEl.style.display = "block";
    stEl.textContent = "Running 5-day unconfirmed email check (daily reminders, Day-4 warnings & Day-5 cleanup)...";
  }
  try {
    const res = await fetch(`${cfg.url.replace(/\/$/, "")}/functions/v1/kratius-account-lifecycle`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        "Content-Type": "application/json",
        "x-admin-passcode": adminPasscodeSession
      },
      body: "{}"
    });
    const data = await res.json();
    if (stEl) {
      stEl.textContent = data.ok
        ? `✅ Lifecycle Check Done — Daily Reminders Sent: ${data.remindedCount || 0} • Day-4 Deletion Warnings: ${data.day4WarnedCount || 0} • Deleted (5+ Days Unconfirmed): ${data.deletedCount || 0}`
        : `⚠️ ${data.error || "Could not run lifecycle check."}`;
    }
    fetchAdminStats(adminPasscodeSession);
  } catch (_) {
    if (stEl) stEl.textContent = "⚠️ Could not reach lifecycle Edge Function.";
  }
});

// 21. Community, Support, Partner Inquiry, Certificate Verifier & Social Sharing (X / LinkedIn / WhatsApp)
onEl("open-community-btn", "click", () => {
  document.getElementById("community-modal")?.classList.add("show");
});
onEl("close-community-btn", "click", () => {
  document.getElementById("community-modal")?.classList.remove("show");
});

onEl("partner-inquiry-form", "submit", async (e) => {
  e.preventDefault();
  const org = document.getElementById("pi-org")?.value.trim() || "";
  const email = document.getElementById("pi-email")?.value.trim() || "";
  const type = document.getElementById("pi-type")?.value || "Partnership";
  const note = document.getElementById("pi-note")?.value.trim() || "";
  const fb = document.getElementById("pi-feedback");
  if (!org || !email) return;

  reportAdminEvent("partner_inquiry", {
    displayName: org,
    loginId: email,
    careerPath: type,
    classTitle: note || "Requested partnership details"
  });
  document.getElementById("partner-inquiry-form").reset();
  if (fb) {
    fb.style.display = "block";
    fb.textContent = `✅ Thank you, ${org}! Your ${type} inquiry has been sent directly to the Kratius Security Lab team—we'll reach out at ${email}!`;
  }
  showInAppNotifToast("🤝 Inquiry Sent!", "Thanks for reaching out to Kratius Security Lab!");
});

document.querySelectorAll(".social-share-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const net = btn.dataset.net;
    const prof = loadProfile();
    const solved = getSolvedCount();
    const url = "https://devm8tree.github.io/kratius-security-lab/";
    const text = `🛡 Training on Kratius Security Lab — Learn. Practise. Secure. (${solved}/500 hands-on cybersecurity classes verified • ${serverState.xp || 0} XP)! Free interactive labs for beginners to pros:`;
    if (net === "x") {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank", "noopener");
    } else if (net === "linkedin") {
      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, "_blank", "noopener");
    } else if (net === "whatsapp") {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener");
    }
  });
});

onEl("cert-verify-btn", "click", async () => {
  const id = (document.getElementById("cert-verify-input")?.value || "").trim().toUpperCase();
  const out = document.getElementById("cert-verify-result");
  if (!out) return;
  out.style.display = "block";
  if (!id) {
    out.textContent = "Enter a Certificate ID (e.g. KSL-CERT-010-XXXXXX) to verify.";
    return;
  }
  const cfg = getSupabaseConfig();
  out.textContent = `Verifying ${id}...`;
  try {
    const res = await fetch(`${cfg.url.replace(/\/$/, "")}/rest/v1/rpc/verify_kratius_certificate`, {
      method: "POST",
      headers: { apikey: cfg.anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ target_cert_id: id })
    });
    const rows = await res.json();
    if (rows && rows[0]) {
      const c = rows[0];
      out.textContent = `✅ VERIFIED OFFICIAL CERTIFICATE — ${c.student_name} • ${c.milestone} Classes Verified (${c.rank_title} • ${c.career_path}) • Issued ${c.issued_at || "Verified"}`;
    } else {
      out.textContent = `❌ No verified certificate found for "${id}". Make sure the learner is signed in with a cloud account and completed the milestone.`;
    }
  } catch (_) {
    out.textContent = "Could not verify certificate right now—please try again.";
  }
});

// 22. Beginner-Friendly 3-Step Guided Journey Bar, Next-Step CTA & First-Time Welcome Modal
const WELCOME_SEEN_KEY = "kratius_welcome_seen_v29";

function updateGuidedJourneyUI(m, step, solved) {
  const s1 = document.getElementById("gj-step-1");
  const s2 = document.getElementById("gj-step-2");
  const s3 = document.getElementById("gj-step-3");
  const ctaBar = document.getElementById("next-step-cta-bar");
  const ctaTxt = document.getElementById("next-step-cta-text");
  const ctaBtn = document.getElementById("next-step-cta-btn");
  if (!s1 || !s2 || !s3) return;

  const done1 = solved || step >= 2;
  const done2 = solved || step >= 3;
  const done3 = solved;

  s1.className = `gj-step ${done1 ? "done" : "active"}`;
  s2.className = `gj-step ${done2 ? "done" : done1 ? "active" : ""}`;
  s3.className = `gj-step ${done3 ? "done" : done2 ? "active" : ""}`;

  if (s2) {
    const labelSpan = s2.querySelector("span:last-child");
    if (labelSpan) labelSpan.textContent = m && m.toolKind === "burp" ? "2. Burp Repeater" : "2. Kali Terminal";
  }

  if (ctaBar && ctaTxt && ctaBtn) {
    const activeTabPane = document.querySelector(".stage-pane.active");
    const activeId = activeTabPane ? activeTabPane.id : "tab-sim";

    if (!solved && step === 2 && activeId !== "tab-terminal") {
      ctaBar.style.display = "flex";
      ctaTxt.textContent = `✅ Step 1 Puzzle Done! Next: open Tab 2 (${m.toolKind === "burp" ? "Burp Repeater" : "Kali Terminal"}) to get your live Flag!`;
      ctaBtn.textContent = m.toolKind === "burp" ? "Open Tab 2 (Burp) →" : "Open Tab 2 (Kali CLI) →";
      ctaBtn.onclick = () => {
        activateStageTab("terminal");
        const target = m.toolKind === "burp" ? document.getElementById("burp-raw-input") : document.getElementById("term-input");
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.focus();
        }
        ctaBar.style.display = "none";
      };
    } else if (!solved && step >= 3) {
      ctaBar.style.display = "flex";
      ctaTxt.textContent = "🎉 Awesome! You earned the live KSL-... Flag — enter it in the FLAG bar below and click Verify Flag!";
      ctaBtn.textContent = "🚩 Jump to FLAG Bar →";
      ctaBtn.onclick = () => {
        const fi = document.getElementById("flag-input");
        if (fi) {
          fi.scrollIntoView({ behavior: "smooth", block: "center" });
          fi.focus();
          fi.classList.add("demo-focus-ring");
          setTimeout(() => fi.classList.remove("demo-focus-ring"), 2400);
        }
      };
    } else {
      ctaBar.style.display = "none";
    }
  }
}

document.querySelectorAll(".gj-step").forEach((btn) => {
  btn.addEventListener("click", () => {
    const go = btn.dataset.go;
    if (go === "sim") {
      activateStageTab("sim");
      document.getElementById("tab-sim")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else if (go === "terminal") {
      activateStageTab("terminal");
      const m = getMission();
      const target = m.toolKind === "burp" ? document.getElementById("burp-raw-input") : document.getElementById("term-input");
      if (target) { target.scrollIntoView({ behavior: "smooth", block: "center" }); target.focus(); }
    } else if (go === "flag") {
      const fi = document.getElementById("flag-input");
      if (fi) {
        fi.scrollIntoView({ behavior: "smooth", block: "center" });
        fi.focus();
        fi.classList.add("demo-focus-ring");
        setTimeout(() => fi.classList.remove("demo-focus-ring"), 2200);
      }
    }
  });
});

function openWelcomeGuideModal() {
  document.getElementById("welcome-guide-modal")?.classList.add("show");
}
function closeWelcomeGuideModal() {
  localStorage.setItem(WELCOME_SEEN_KEY, "1");
  document.getElementById("welcome-guide-modal")?.classList.remove("show");
}

onEl("open-welcome-guide-btn", "click", openWelcomeGuideModal);
onEl("close-welcome-guide-btn", "click", closeWelcomeGuideModal);
onEl("wg-start-now-btn", "click", () => {
  closeWelcomeGuideModal();
  activateStageTab("sim");
  const firstEl = document.querySelector("#tab-sim .pkt-row, #tab-sim .sim-box");
  if (firstEl) {
    firstEl.scrollIntoView({ behavior: "smooth", block: "center" });
    firstEl.classList.add("demo-focus-ring");
    setTimeout(() => firstEl.classList.remove("demo-focus-ring"), 2600);
  }
});
onEl("wg-run-demo-btn", "click", () => {
  closeWelcomeGuideModal();
  runHumanGuidedAssist(true);
});

function maybeShowFirstTimeWelcome() {
  if (new URLSearchParams(window.location.search).get("admin") === "1") return;
  if (!localStorage.getItem(WELCOME_SEEN_KEY) && getSolvedCount() === 0) {
    setTimeout(openWelcomeGuideModal, 450);
  }
}

attachAntiPasteToCommandInputs();
applySeasonalTheme();
boot().then(maybeShowFirstTimeWelcome);
checkSalahPrayerReminders();
loadGlobalLeaderboard();
renderCertificatesGallery();
