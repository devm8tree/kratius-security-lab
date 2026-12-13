// Kratius Security Lab — 300 Distinct Thinking Classes (Beginner • Intermediate • Master Class)
// Every consecutive class uses a DIFFERENT interactive puzzle mechanic AND a DIFFERENT HTTP/Terminal verification method!

const TRACK_SPECS = [
  // === BEGINNER TIER: CLASSES 001 - 100 ===
  {
    trackId: 1,
    name: "Track 1: HTTP & Burp Suite Proxy Foundations",
    level: "Beginner",
    laptopTool: "Burp Suite + Chrome",
    target: "Burp Proxy + Local HTTP Lab",
    lessons: [
      "HTTP Status Codes & Response Headers",
      "GET vs POST Request Anatomy",
      "URL Percent-Encoding (%20 & Symbols)",
      "Spotting Risky Debug Headers in Responses",
      "WSL Kali Permissions & Curl Basics",
      "Public vs Admin Route Access Matrix",
      "Choosing the Right Output Escaping Context",
      "Building a Safe Set-Cookie Header",
      "Spotting Missing Ownership Checks in Code",
      "Parameterized Queries vs String Gluing",
      "Auditing Readable Claims Inside Tokens",
      "Locking Down Wildcard CORS Headers",
      "Host Header Virtual Site Routing",
      "POST Form Bodies vs URL Query Privacy",
      "Decoding Multi-Part Transport Strings",
      "Stripping Server Version Leak Banners",
      "Auditing World-Writable Config Files",
      "Protecting Internal Metrics & Status Paths",
      "HTML Attribute vs Text Escaping Rules",
      "Track 1 Checkpoint: Smart HTTP Analyst"
    ]
  },
  {
    trackId: 2,
    name: "Track 2: WSL Kali Linux & Terminal Skills",
    level: "Beginner",
    laptopTool: "WSL Kali Terminal",
    target: "WSL Kali Linux + CLI Sandbox",
    lessons: [
      "Inspecting Headers From Kali With curl -I",
      "Sending JSON Payloads via curl -X POST",
      "Decoding Percent-Encoded Log URLs",
      "Auditing Exposed X-Powered-By Headers",
      "Locking Private SSH Keys With chmod 600",
      "Separating Guest, User & Root Web Routes",
      "Sanitizing Terminal & Web Log Reflections",
      "Cookie Flags Observed in curl Verbose Mode",
      "Reviewing Backend File-Read Ownership Logic",
      "Safe Database Lookups in CLI Scripts",
      "Inspecting Bearer Tokens on the Command Line",
      "Hardening Local Listener & Origin Policies",
      "Verifying Tool Checksums & Header Integrity",
      "Testing API Verbs With Custom Content-Types",
      "Translating Encoded Environment Clues",
      "Catching Misconfigured Cache-Control Headers",
      "Fixing Over-Permissive Webroot Folders",
      "Enforcing Least-Privilege Endpoint Guards",
      "Preventing Unescaped Error Page Echoes",
      "Track 2 Checkpoint: WSL Kali Analyst Drill"
    ]
  },
  {
    trackId: 3,
    name: "Track 3: Client Architecture & OWASP Juice Shop",
    level: "Beginner",
    laptopTool: "Chrome DevTools + Burp",
    target: "OWASP Juice Shop Concepts",
    lessons: [
      "Auditing Storefront HTTP Metadata",
      "Validating Checkout POST Payloads Server-Side",
      "Decoding Hidden Bundle Route Parameters",
      "Finding Leaked Source-Map & Debug Headers",
      "Securing Backup Files Left in Web Folders",
      "Designing Role Guards for Hidden SPA Routes",
      "Escaping Product Search & Review Previews",
      "Securing Shopping Cart Session Cookies",
      "Preventing Basket ID Tampering Across Users",
      "Parameterizing Product Catalog Search Filters",
      "Checking Storefront JWT Role Claims",
      "Restricting Cross-Origin Storefront API Calls",
      "Inspecting API Preflight & Redirect Chains",
      "Rejecting Tampered Discount POST Fields",
      "Unpacking Encoded Coupon & Tracking Strings",
      "Removing Verbose Stack Trace Headers",
      "Cleaning Up Exposed .bak & .env Assets",
      "Locking Swagger & Internal Metrics Views",
      "Safe DOM Rendering With textContent",
      "Track 3 Checkpoint: Juice Shop Defense"
    ]
  },
  {
    trackId: 4,
    name: "Track 4: Input Validation & Output Encoding (DVWA)",
    level: "Beginner",
    laptopTool: "Chrome + Burp Repeater",
    target: "DVWA Defensive Comparison",
    lessons: [
      "Tracing Input Echoes in HTTP Responses",
      "Enforcing Strict Schemas on POST Forms",
      "Decoding Double-Encoded Query Inputs",
      "Verifying X-Content-Type-Options: nosniff",
      "Securing Upload Temp Directories in Linux",
      "Isolating Public Uploads From Admin Views",
      "HTML Entity Encoding vs Raw Echoes",
      "Binding Anti-CSRF Cookies With SameSite",
      "Checking Author Ownership Before Comment Edits",
      "Prepared Statements for Guestbook Forms",
      "Validating Token Integrity Before Rendering",
      "Crafting a Strong Content-Security-Policy",
      "Inspecting Redirect Location Header Safety",
      "Validating JSON Mutation Requests",
      "Decoding Hex & URL Obfuscated Strings",
      "Spotting Missing Frame-Ancestors Headers",
      "Restricting Script Permissions on Upload Folders",
      "Role-Checking Moderation Action Endpoints",
      "Attribute-Safe Quoting in HTML Templates",
      "Track 4 Checkpoint: Output Encoding Shield"
    ]
  },
  {
    trackId: 5,
    name: "Track 5: Cookies, Sessions & Authentication",
    level: "Beginner",
    laptopTool: "Burp Suite + Chrome",
    target: "OWASP WebGoat Auth Foundations",
    lessons: [
      "Inspecting Set-Cookie Headers in Burp",
      "Securing Login POST Requests & Rate Limits",
      "Analyzing Encoded Password-Reset URLs",
      "Catching Cacheable Authenticated Pages",
      "Protecting Credential Vault Files on Linux",
      "Step-Up Auth Matrix for Account Settings",
      "Preventing Username Leaks in Error Banners",
      "HttpOnly, Secure & __Host- Cookie Blueprint",
      "Rotating & Binding Session IDs to Owners",
      "Parameterized Account Lookup on Sign-In",
      "Short-Lived Session Claims & Expiry Checks",
      "HSTS & HTTPS-Only Login Enforcement",
      "Auditing Logout Session Destruction Headers",
      "Validating MFA Verification POST Flows",
      "Spotting Predictable Base64 Reset Tokens",
      "Removing Token Leaks From Referer Headers",
      "Hardening Auth Log File Permissions",
      "Separating User Self-Service From Admin Reset",
      "Safe Rendering of Account Activity Feeds",
      "Track 5 Checkpoint: Beginner Tier Graduation!"
    ]
  },

  // === INTERMEDIATE TIER: CLASSES 101 - 200 ===
  {
    trackId: 6,
    name: "Track 6: Broken Access Control & IDOR (WebGoat)",
    level: "Intermediate",
    laptopTool: "Burp Repeater",
    target: "OWASP WebGoat Access Control",
    lessons: [
      "Tracing Object IDs in API Response Headers",
      "Auditing POST/PUT Profile Update Ownership",
      "Decoding Opaque Base64 Object Identifiers",
      "Spotting Missing Auth Headers on Sub-Routes",
      "Checking Linux File ACLs on Shared Storage",
      "Multi-Tenant Organization RBAC Matrix",
      "Safe Rendering of Cross-Team Shared Notes",
      "Scoping Session Cookies to Tenant Subpaths",
      "Patching Classic IDOR in Invoice Controllers",
      "Scoping SQL Queries With AND owner_id = ?",
      "Verifying Tenant Claims Inside Bearer Tokens",
      "Blocking Cross-Origin Credentialed Reads",
      "Auditing Indirect Object Reference Maps",
      "Blocking Mass-Assignment of isAdmin in POST",
      "Unmasking Sequential IDs Inside Encoded Slugs",
      "Detecting Bypasses via X-Original-URL Headers",
      "Securing Export Drop-Folders on Disk",
      "Enforcing HTTP Verb Guards on DELETE Routes",
      "Preventing Stored Markup in Shared Tickets",
      "Track 6 Checkpoint: Zero-IDOR API Audit"
    ]
  },
  {
    trackId: 7,
    name: "Track 7: SQL Parameterization & Database Defense",
    level: "Intermediate",
    laptopTool: "Chrome + WSL Kali",
    target: "OWASP WebGoat / DVWA SQL Lab",
    lessons: [
      "Spotting Database Fingerprints in Headers",
      "Validating Structured Filter JSON in POST",
      "Decoding URL-Encoded Filter Operators",
      "Suppressing Verbose SQL Diagnostic Headers",
      "Locking Down MySQL/Postgres Config Files",
      "Separating Read-Only Reporting API Routes",
      "Escaping Database Results Rendered in HTML",
      "Securing DB Admin Portal Session Cookies",
      "Row-Level Ownership Checks in Repository Code",
      "Refactoring Dynamic WHERE Clauses to '?'",
      "Validating Service Tokens Before DB Queries",
      "Network & Egress Policies for DB Subnets",
      "Auditing Query Timing & Pagination Headers",
      "Type-Checking Numeric Sort POST Payloads",
      "Analyzing Encoded Search Cursors",
      "Catching Leaked Connection-Pool Debug Headers",
      "Least-Privilege Linux Users for DB Daemons",
      "Allowlisting Public Search vs Internal Reports",
      "Safe JSON Serialization of Query Outputs",
      "Track 7 Checkpoint: Database Hardening Mastery"
    ]
  },
  {
    trackId: 8,
    name: "Track 8: API Security & JWT Verification (crAPI)",
    level: "Intermediate",
    laptopTool: "Burp Suite + WSL Kali curl",
    target: "OWASP crAPI",
    lessons: [
      "Inspecting API Rate-Limit & Auth Headers",
      "Enforcing Strict JSON Schemas on API POSTs",
      "Decoding Base64Url JWT Segments Manually",
      "Catching Internal Microservice Header Leaks",
      "Securing Private Signing Keys on Linux Hosts",
      "Microservice Endpoint Authorization Matrix",
      "DTO Filtering & Safe Error Serialization",
      "Refresh-Token Cookie Hardening (HttpOnly)",
      "Preventing BOLA / IDOR on Vehicle & Order APIs",
      "Parameterized Filters on API Search Routes",
      "Rejecting 'alg: none' & Expired JWT Claims",
      "API Gateway CORS & Origin Pinning",
      "Auditing Webhook HMAC Signature Headers",
      "Protecting OTP & Password Reset POST Flows",
      "Inspecting Opaque vs Structured Access Tokens",
      "Stripping X-Internal-User Gateway Headers",
      "Rotating Key Files Safely With Least Privilege",
      "Locking Shadow & Deprecated /v1 API Paths",
      "Preventing Markup Injection in API Docs",
      "Track 8 Checkpoint: crAPI Security Audit"
    ]
  },
  {
    trackId: 9,
    name: "Track 9: Browser Headers, CORS & Server Hardening",
    level: "Intermediate",
    laptopTool: "WSL Kali curl + Burp",
    target: "Hardened Web Gateway Lab",
    lessons: [
      "Full Security Header Posture Inspection",
      "Validating Webhook & Callback POST Origins",
      "Canonicalizing Encoded File-Path Parameters",
      "Identifying Missing HSTS & nosniff Headers",
      "Chroot & Non-Root Web Worker Permissions",
      " isolating Internal Metadata & Admin Subpaths",
      "CSP Nonce & Context-Aware Script Escaping",
      "__Host- Prefix Cookie Integrity Verification",
      "SSRF Guard: Blocking Internal IP Lookups",
      "Safe Parameter Binding in Audit Loggers",
      "Validating Audience & Issuer on Gateway JWTs",
      "Eliminating Wildcard CORS With Credentials",
      "Checking Subresource Integrity Response Headers",
      "Safe XML/JSON Parser POST Configuration",
      "Detecting Open-Redirect Encoded Next Links",
      "Hardening Reverse-Proxy X-Forwarded Headers",
      "Securing TLS Private Key Permissions (0600)",
      "Firewalling Management Ports From Public Routes",
      "Sanitizing User-Supplied Filename Renders",
      "Track 9 Checkpoint: Hardened Web Gateway"
    ]
  },
  {
    trackId: 10,
    name: "Track 10: Network, Container & Linux Hardening",
    level: "Intermediate",
    laptopTool: "WSL Kali Terminal",
    target: "WSL Kali + Docker Security Stack",
    lessons: [
      "Auditing Container Service Banner Headers",
      "Securing Docker Registry Webhook POSTs",
      "Inspecting Base64 Kubernetes Secret Manifests",
      "Spotting Exposed Container Health Debug Headers",
      "Non-Root UID & Read-Only Filesystem Checks",
      "Internal Bridge vs Public Port Exposure Matrix",
      "Sanitizing Container Log Viewer Dashboards",
      "Orchestrator Dashboard Session Cookie Policy",
      "Verifying Namespace Ownership in Cluster APIs",
      "Parameterized Queries in Sidecar Telemetry",
      "Short-Lived ServiceAccount Token Auditing",
      "Default-Deny Egress & Origin Policies",
      "Verifying Image Digest Attestation Headers",
      "Validating Deployment Admission POST Webhooks",
      "Decoding Environment ConfigMap Encodings",
      "Removing Debug Profiler Headers in Production",
      "Auditing Sudoers & Linux Capability Drops",
      "Protecting /metrics & /pprof Diagnostic Paths",
      "Escaping Alert Payloads in Ops Portals",
      "Track 10 Checkpoint: Intermediate Tier Graduation!"
    ]
  },

  // === MASTER CLASS TIER: CLASSES 201 - 300 ===
  {
    trackId: 11,
    name: "Master Track 11: Zero-Trust Architecture & Threat Modeling",
    level: "Master Class",
    laptopTool: "Burp Suite + WSL Kali",
    target: "Master Zero-Trust Lab",
    lessons: [
      "mTLS & Workload Identity Header Attestation",
      "Idempotent Financial POST Mutation Design",
      "Analyzing Envelope-Encrypted Key Metadata",
      "Zero-Trust Gateway Header Sanitization",
      "HSM & KMS Key-Custody Linux Controls",
      "Cell-Based Blast-Radius Access Matrix",
      "Cross-Boundary Data Sanitization Pipelines",
      "Hardware-Bound Session & Step-Up Cookies",
      "Eliminating TOCTOU Race Conditions in Code",
      "Row-Level Security & Parameterized Tenancy",
      "Sender-Constrained Token Claims Verification",
      "Zero-Trust Micro-Segmentation Policy Builder",
      "STRIDE Trust-Boundary Header Telemetry",
      "Dual-Control High-Risk Approval POST Flows",
      "Auditing Cryptographic Key-Rotation Identifiers",
      "Fail-Closed Proxy Header Enforcement",
      "Immutable System Binary & Config Permissions",
      "Policy-as-Code Route Authorization Engine",
      "Privacy-Preserving Redacted UI Rendering",
      "Master Track 11 Capstone: Zero-Trust Blueprint"
    ]
  },
  {
    trackId: 12,
    name: "Master Track 12: Advanced OAuth2, OIDC & Passkey Defense",
    level: "Master Class",
    laptopTool: "Burp Suite + Chrome",
    target: "Master Identity & OAuth Lab",
    lessons: [
      "OIDC Discovery & Security Header Audit",
      "OAuth2 Token Exchange POST With PKCE Verifier",
      "Validating Encoded OAuth 'state' & 'nonce' Values",
      "Preventing Token Leakage in Referer & Cache Headers",
      "Protecting Identity Provider Signing Keystores",
      "Granular OAuth Scope & Consent Route Matrix",
      "Phishing-Resistant Login Prompt Rendering",
      "BFF Confidential Session Cookie Architecture",
      "Preventing OAuth Account Mix-Up in Callbacks",
      "Parameterized Identity Federation Lookups",
      "DPoP Proof & Asymmetric JWT Pinning",
      "Exact Redirect-URI Origin Pinning Policy",
      "WebAuthn Origin & Challenge Header Checks",
      "Refresh-Token Reuse Detection POST Flows",
      "Inspecting FIDO2 ClientData Base64Url Structures",
      "Continuous Access Evaluation Signal Headers",
      "JIT Privileged Session Linux Audit Controls",
      "Isolating Federation Admin Endpoints",
      "Safe Error Handling in OAuth Redirect Views",
      "Master Track 12 Capstone: Phishing-Resistant Auth"
    ]
  },
  {
    trackId: 13,
    name: "Master Track 13: Secure Code Review & Supply-Chain Integrity",
    level: "Master Class",
    laptopTool: "WSL Kali Terminal",
    target: "Master Source & Supply-Chain Lab",
    lessons: [
      "SBOM & Signed Artifact Attestation Headers",
      "Validating Signed Release Webhook POSTs",
      "Inspecting SLSA Provenance Base64 Bundles",
      "Catching CI/CD Artifact Cache Poison Headers",
      "Locking CI Runner Secrets & File Permissions",
      "Artifact Registry Read vs Publish Access Matrix",
      "Preventing Terminal & HTML Injection in Build Logs",
      "Securing Package Portal Maintainer Sessions",
      "Code Review: Safe execFile vs Shell Concatenation",
      "Taint-Safe Database Repository Abstractions",
      "Verifying Ephemeral CI OIDC Workload Tokens",
      "Strict Registry Namespace & Egress Pinning",
      "Reproducible Build Checksum Header Verification",
      "Schema-Guarded Deserialization POST Handlers",
      "Auditing Encoded Lockfile Integrity Hashes",
      "Eliminating Timing Leaks in Secret Headers",
      "Pre-Commit Secret Hook & Git Permission Hygiene",
      "Protecting Internal Package Mirror Endpoints",
      "Linear-Time Regex & Safe Template Rendering",
      "Master Track 13 Capstone: Full Secure Code Audit"
    ]
  },
  {
    trackId: 14,
    name: "Master Track 14: Detection Engineering, SIEM & Forensics",
    level: "Master Class",
    laptopTool: "WSL Kali + Burp Suite",
    target: "Master SOC & Detection Lab",
    lessons: [
      "Correlating Distributed Trace-ID Headers",
      "Structured SIEM Alert Ingestion POST Schemas",
      "Decoding Suspicious Encoded Query Telemetry",
      "Detecting Anomalous Proxy Bypass Headers",
      "Forensic Log File Immutability & Permissions",
      "SOC Triage vs Containment Action Role Matrix",
      "Preventing Log-Viewer XSS in Analyst Consoles",
      "Hardening SIEM Analyst Session Cookies",
      "Spotting Privilege-Escalation Patterns in Code",
      "Parameterized Threat-Hunting Log Queries",
      "Detecting Forged or Replayed Token Claims",
      "Automated Egress Quarantine Policy Rules",
      "Honeytoken & Canary Header Trigger Analysis",
      "Incident Containment Webhook POST Verification",
      "Reconstructing Timelines From Encoded Artifacts",
      "Alerting on Missing Security Posture Headers",
      "File Integrity Monitoring (FIM) Baseline Checks",
      "Protecting Forensic Evidence Vault Endpoints",
      "Redacting Secrets & PII From Alert Renders",
      "Master Track 14 Capstone: Live Incident Triage"
    ]
  },
  {
    trackId: 15,
    name: "Master Track 15: Grandmaster Security Architect Capstone",
    level: "Master Class",
    laptopTool: "WSL Kali + Burp + Chrome",
    target: "Kratius Grandmaster Arena",
    lessons: [
      "Grandmaster Drill 1: Enterprise Header Telemetry",
      "Grandmaster Drill 2: Mutating API Schema Defense",
      "Grandmaster Drill 3: Multi-Layer Encoding Analysis",
      "Grandmaster Drill 4: Gateway Header Trust Audit",
      "Grandmaster Drill 5: Production Host Hardening",
      "Grandmaster Drill 6: Enterprise RBAC & ABAC Matrix",
      "Grandmaster Drill 7: Multi-Context XSS Elimination",
      "Grandmaster Drill 8: Resilient Session Architecture",
      "Grandmaster Drill 9: Zero-BOLA Controller Verification",
      "Grandmaster Drill 10: Data-Layer Injection Immunity",
      "Grandmaster Drill 11: Cryptographic Token Pinning",
      "Grandmaster Drill 12: Strict Browser & CORS Posture",
      "Grandmaster Drill 13: Zero-Trust Service Mesh Check",
      "Grandmaster Drill 14: Phishing-Resistant Auth Flow",
      "Grandmaster Drill 15: Supply-Chain SLSA Verification",
      "Grandmaster Drill 16: High-Signal Detection Audit",
      "Grandmaster Drill 17: Container Runtime Isolation",
      "Grandmaster Drill 18: Critical API Boundary Lock",
      "Grandmaster Drill 19: Executive Risk Sign-Off",
      "Grandmaster Cyber Graduation Capstone!"
    ]
  }
];

const CELEBRATION_PACKS = [
  { emojis: ["💃", "🕺", "🎉", "✨", "🥳"], praise: "Awesome work! Smart thinking—you solved that method cleanly!" },
  { emojis: ["👑", "🔥", "🚀", "💃", "🎊"], praise: "Spot-on analysis! Next class is now unlocked!" },
  { emojis: ["🦸‍♀️", "⚡", "🏆", "🕺", "🌟"], praise: "Brilliant brainwork! You really understood how that worked!" },
  { emojis: ["🪩", "🎶", "💃", "🙌", "💎"], praise: "Celebration time! Sharp eyes and clean security reasoning!" },
  { emojis: ["🎈", "🥳", "👏", "🕺", "🎯"], praise: "Bullseye! You didn't guess—you solved it the smart way!" },
  { emojis: ["🌈", "✨", "💃", "🏅", "🚀"], praise: "Unstoppable! Another security method mastered!" },
  { emojis: ["🥁", "🎺", "🕺", "💃", "🎆"], praise: "Cue the celebration band! Clean technical execution!" },
  { emojis: ["🦋", "💫", "👑", "🥳", "🎉"], praise: "Great focus! Your cybersecurity instincts are growing fast!" }
];

// 12 Distinct Interactive Brain-Thinking Mechanics (Never repeats twice in a row!)
const MECHANIC_TYPES = [
  "header-hunt",       // 1. Inspect shuffled packets & decode header
  "method-composer",   // 2. Build the right HTTP Verb (POST vs GET) & Content-Type
  "url-cipher-lab",    // 3. Decode percent/Base64 clue & type the hidden value yourself
  "header-detective",  // 4. Spot the 1 risky header among 4 & pick the fix
  "kali-perm-audit",   // 5. Inspect 4 Linux ls -la / log entries & run the exact fix
  "rbac-matrix",       // 6. Set all 3 route permission dropdowns accurately
  "encoding-context",  // 7. Pick the exact escaping function for the HTML/JS/JSON context
  "cookie-architect",  // 8. Toggle the exact safe Set-Cookie flags (avoiding traps!)
  "idor-code-review",  // 9. Click the vulnerable line in a 5-line controller & patch it
  "sql-param-lab",     // 10. Choose true PreparedStatement binding over fake regex/blacklist fixes
  "jwt-claim-auditor", // 11. Diagnose the exact JWT flaw (alg:none / expired / leaked secret)
  "cors-csp-hardener"  // 12. Replace dangerous CORS/CSP config with strict allowlist policy
];

function getServerChallengeGuide(num) {
  const mode = (num - 1) % 6;
  const code = String(num).padStart(3, "0");
  const origin = (typeof window !== "undefined" && window.location && window.location.origin && window.location.origin !== "null")
    ? window.location.origin
    : "http://127.0.0.1:8090";
  const url = `${origin}/api/challenge/${num}`;

  if (mode === 0) {
    return {
      toolKind: "terminal",
      modeName: "HTTP Header Probe",
      prompt: `In Tab 2 (Kali Terminal), type a HEAD header-only request against ${url} (no copy-paste!).`
    };
  }
  if (mode === 1) {
    return {
      toolKind: "burp",
      modeName: "Burp Repeater POST Packet",
      prompt: `In Tab 2 (Burp Repeater), edit the raw HTTP packet from GET to POST with JSON Content-Type and a JSON body, then click Send!`
    };
  }
  if (mode === 2) {
    return {
      toolKind: "terminal",
      modeName: "Kali Log Grep Search",
      prompt: `In Tab 2 (Kali Terminal), type a grep search for "VERIFY_${code}" inside audit_${code}.log!`
    };
  }
  if (mode === 3) {
    return {
      toolKind: "burp",
      modeName: "Burp Repeater Header Edit",
      prompt: `In Tab 2 (Burp Repeater), add custom header 'X-Audit-Class: ${code}' to the raw HTTP request and click Send!`
    };
  }
  if (mode === 4) {
    return {
      toolKind: "terminal",
      modeName: "Kali Permission Hardening (chmod)",
      prompt: `In Tab 2 (Kali Terminal), lock 'id_rsa_${code}.key' to owner-only read/write permissions (600) using chmod!`
    };
  }
  return {
    toolKind: "terminal",
    modeName: "Kali Listening Socket Audit (ss)",
    prompt: `In Tab 2 (Kali Terminal), audit active TCP/UDP listening sockets & processes using the 'ss' command!`
  };
}

function buildAll300Classes() {
  const classes = [];
  let num = 1;

  TRACK_SPECS.forEach((track) => {
    track.lessons.forEach((lessonTitle) => {
      const code = String(num).padStart(3, "0");
      const mechanic = MECHANIC_TYPES[(num - 1) % MECHANIC_TYPES.length];
      const ch = getServerChallengeGuide(num);

      const asciiTitle = lessonTitle.replace(/[^\x20-\x7E]/g, "-");
      const plainClue = `verify-${code}`;
      const b64Clue = typeof btoa === "function"
        ? btoa(`${asciiTitle} :: ${plainClue}`)
        : Buffer.from(`${asciiTitle} :: ${plainClue}`, "utf8").toString("base64");

      classes.push({
        num,
        id: `c${num}`,
        code,
        trackId: track.trackId,
        trackName: track.name,
        level: track.level,
        laptopTool: track.laptopTool,
        target: track.target,
        shortTitle: lessonTitle,
        title: `Class #${code}: ${lessonTitle}`,
        mechanic,
        toolKind: ch.toolKind,
        challengeMode: ch.modeName,
        challengePrompt: ch.prompt,
        b64Clue,
        plainClue,
        // Randomized target slot (0, 1, 2, or 3) so she can NEVER blindly click the 2nd item!
        correctSlot: (num * 7 + 1) % 3
      });

      num++;
    });
  });

  return classes;
}

window.KRATIUS_MISSIONS = buildAll300Classes();
window.KRATIUS_CELEBRATIONS = CELEBRATION_PACKS;
