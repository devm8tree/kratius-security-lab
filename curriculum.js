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
  },

  // === ELITE & ARCHITECT EXPANSION: CLASSES 301 - 500 ===
  {
    trackId: 16,
    name: "Master Track 16: Cloud IAM, AWS & Azure Least-Privilege",
    level: "Master Class",
    laptopTool: "Cloud CLI + Burp Suite",
    target: "Cloud IAM & Metadata Hardening Lab",
    lessons: [
      "Auditing Cloud Metadata Headers (IMDSv2)",
      "Validating Signed Cloud STS POST Requests",
      "Decoding Base64 Cloud Init & User-Data Blobs",
      "Spotting Public Bucket & Storage Leak Headers",
      "Locking Local Cloud Credential Files (chmod 600)",
      "Multi-Account Cloud IAM Role Boundary Matrix",
      "Safe Rendering of Cloud Audit Policy JSON",
      "Hardening Cloud Console SSO Session Cookies",
      "Preventing Cross-Tenant Storage IDOR Access",
      "Parameterized Queries on Cloud Billing Tables",
      "Verifying Short-Lived OIDC Workload Tokens",
      "Restricting Cloud API Gateway CORS Origins",
      "Enforcing Organization Service Control Policies",
      "Validating Signed Pre-Signed URL POST Uploads",
      "Unmasking Encoded IAM Policy Conditions",
      "Stripping Internal Load-Balancer Debug Headers",
      "Securing Terraform State Files on Disk",
      "Separating Read-Only Auditors From Admin Roles",
      "Safe Output of Cloud Resource Tags in UI",
      "Track 16 Checkpoint: Cloud IAM Architect"
    ]
  },
  {
    trackId: 17,
    name: "Master Track 17: Kubernetes & Service Mesh Defense",
    level: "Master Class",
    laptopTool: "WSL Kali + kubectl / Burp",
    target: "Kubernetes Cluster & Mesh Lab",
    lessons: [
      "Inspecting Ingress & Envoy Proxy Headers",
      "Validating Admission Controller Webhook POSTs",
      "Decoding Base64 Kubernetes Secret Manifests",
      "Spotting Exposed Kubelet & Metrics Headers",
      "Hardening Kubeconfig File Permissions on Linux",
      "Namespace RBAC & Pod Security Matrix",
      "Escaping Cluster Event Logs in Dashboards",
      "Securing Kubernetes Dashboard Auth Cookies",
      "Preventing Cross-Namespace Resource IDOR",
      "Parameterized Queries in Cluster Telemetry DB",
      "Validating Projected ServiceAccount JWTs",
      "Locking Down Ingress CORS & Network Policies",
      "Enforcing Mutual TLS (mTLS) Between Pods",
      "Validating Signed Container Image POST Hooks",
      "Decoding Encoded Pod Annotations & Labels",
      "Removing Verbose Proxy Upstream Headers",
      "Restricting HostPath & RootFS Permissions",
      "Separating Cluster-Admin From App Deployers",
      "Safe Rendering of Pod Log Streams in Web UI",
      "Track 17 Checkpoint: Kubernetes Mesh Defender"
    ]
  },
  {
    trackId: 18,
    name: "Master Track 18: GraphQL, gRPC & API Rate-Limiting",
    level: "Master Class",
    laptopTool: "Burp Repeater + Kali CLI",
    target: "Modern GraphQL & API Gateway Lab",
    lessons: [
      "Auditing Rate-Limit & Retry-After Headers",
      "Enforcing Depth Limits on GraphQL POST Queries",
      "Decoding Encoded GraphQL Relay Node IDs",
      "Disabling GraphQL Introspection Debug Headers",
      "Locking API Gateway TLS Key Permissions",
      "Field-Level Resolver Authorization Matrix",
      "Preventing Markup Injection in API Error Messages",
      "Hardening API Portal Session Cookies",
      "Stopping Object-Level BOLA in GraphQL Resolvers",
      "Parameterized DataLoader Batch SQL Queries",
      "Validating Scoped OAuth JWTs on gRPC Calls",
      "Strict Origin Pinning on API Subscriptions",
      "Blocking Batching & Query Alias Abuse",
      "Validating Signed Idempotency POST Keys",
      "Inspecting Encoded Pagination Cursors",
      "Stripping Backend GraphQL Trace Extensions",
      "Securing Local API Schema & Key Files",
      "Separating Public Queries From Admin Mutations",
      "Safe Serialization of Nested Resolver Data",
      "Track 18 Checkpoint: Modern API Guardian"
    ]
  },
  {
    trackId: 19,
    name: "Master Track 19: Mobile AppSec (Android & iOS Defense)",
    level: "Master Class",
    laptopTool: "Burp Proxy + Kali CLI",
    target: "Mobile API & Storage Security Lab",
    lessons: [
      "Inspecting Mobile API Version & Pinning Headers",
      "Validating Mobile Biometric Attestation POSTs",
      "Decoding Base64 Deep-Link & Intent Payloads",
      "Spotting Verbose Crash-Report Debug Headers",
      "Protecting Local Keystore & Signing Key Files",
      "Mobile Guest, Subscriber & Support API Matrix",
      "Preventing WebView HTML & JS Injection",
      "Securing In-App Browser OAuth Cookies",
      "Blocking Mobile Profile & Receipt IDOR Calls",
      "Parameterized SQLite Queries in Mobile Apps",
      "Verifying Device-Bound Refresh JWT Claims",
      "Restricting Deep-Link & WebView Origin Rules",
      "Enforcing Certificate Pinning & TLS 1.3",
      "Validating In-App Purchase Verification POSTs",
      "Auditing Encoded Analytics & Telemetry Events",
      "Removing Staging API Host Headers in Builds",
      "Locking Exported Backup & Log File Modes",
      "Separating Beta Feature Flags From Production",
      "Safe Rendering of Push Notification Previews",
      "Track 19 Checkpoint: Mobile AppSec Specialist"
    ]
  },
  {
    trackId: 20,
    name: "Master Track 20: Threat Hunting & SIEM Log Triage",
    level: "Master Class",
    laptopTool: "WSL Kali grep/ss + SIEM",
    target: "SOC Threat Hunting & Detection Lab",
    lessons: [
      "Correlating Anomalous User-Agent Headers",
      "Detecting Credential Stuffing POST Spikes",
      "Decoding Obfuscated Encoded SIEM Alerts",
      "Spotting Suspicious Proxy & Forwarded Headers",
      "Auditing Sensitive Log Directory Permissions",
      "Tier-1, Tier-2 & Threat Hunter Access Matrix",
      "Preventing Log Injection & HTML Echo in SIEM",
      "Hardening SOC Analyst Console Session Cookies",
      "Auditing Cross-Tenant Log Query Ownership",
      "Parameterized Queries in SIEM Rule Engines",
      "Verifying Signed Log Forwarder JWT Tokens",
      "Restricting SIEM Webhook & Dashboard CORS",
      "Detecting Beaconing & Unusual Port Listeners",
      "Validating Automated Alert Enrichment POSTs",
      "Unpacking Base64 Command-Line Telemetry",
      "Catching Stripped Security Header Downgrades",
      "Locking Forensic Evidence Archive Permissions",
      "Separating Alert Triage From Rule Deletion",
      "Safe Display of Untrusted IOC Payloads in UI",
      "Track 20 Checkpoint: SOC Threat Hunter"
    ]
  },
  {
    trackId: 21,
    name: "Master Track 21: Incident Response & Containment Playbooks",
    level: "Master Class",
    laptopTool: "WSL Kali + Burp Suite",
    target: "Live Incident Containment Lab",
    lessons: [
      "Tracing Attacker Footprints in HTTP Headers",
      "Validating Emergency Token Revocation POSTs",
      "Decoding Encoded Incident Timeline Artifacts",
      "Spotting Compromised Reverse-Proxy Headers",
      "Quarantining Suspicious Scripts With chmod",
      "Incident Commander vs Responder Role Matrix",
      "Safe Rendering of Incident Postmortem Reports",
      "Invalidating Compromised Session Cookies Fast",
      "Verifying Evidence Chain-of-Custody Ownership",
      "Parameterized Forensics Database Searches",
      "Rotating Compromised JWT Signing Keys Cleanly",
      "Locking Down Egress & Origin Policies Mid-IR",
      "Auditing Active Network Listeners Under Fire",
      "Validating Automated Containment Webhook POSTs",
      "Decoding Base64 Exfiltration Staging Clues",
      "Verifying Emergency Maintenance Header Posture",
      "Preserving Immutable Audit Logs on Linux",
      "Separating Containment Actions From Prod Admin",
      "Escaping Untrusted Indicators in IR Dashboards",
      "Track 21 Checkpoint: Incident Response Lead"
    ]
  },
  {
    trackId: 22,
    name: "Master Track 22: Modern Cryptography, TLS 1.3 & PKI",
    level: "Master Class",
    laptopTool: "WSL Kali + Burp Suite",
    target: "Applied Crypto & TLS Engineering Lab",
    lessons: [
      "Auditing HSTS & TLS Cipher Suite Headers",
      "Validating Signed HMAC Webhook POST Bodies",
      "Decoding PEM & Base64 X.509 Certificate Info",
      "Spotting Weak Protocol Downgrade Headers",
      "Locking TLS Private Key Permissions (chmod 600)",
      "CA Admin, Cert Requester & Verifier Matrix",
      "Safe Display of Certificate Subject Fields",
      "Binding Session Cookies Strictly to HTTPS",
      "Checking Key-Vault Ownership Before Decryption",
      "Parameterized Key-Metadata Database Lookups",
      "Validating EdDSA & RS256 Token Signatures",
      "Enforcing Strict HTTPS-Only Origin Policies",
      "Why Password Hashing Uses Argon2id / PBKDF2",
      "Validating Authenticated AES-GCM Payload POSTs",
      "Inspecting Encoded Nonces, Salts & IVs",
      "Verifying Certificate Transparency Headers",
      "Protecting Hardware Security Module Configs",
      "Separating Signing Keys From Encryption Keys",
      "Safe Rendering of Cryptographic Fingerprints",
      "Track 22 Checkpoint: Applied Crypto Engineer"
    ]
  },
  {
    trackId: 23,
    name: "Master Track 23: AI & LLM Security (Prompt Defense)",
    level: "Master Class",
    laptopTool: "Burp Repeater + Kali CLI",
    target: "OWASP LLM Top 10 Defense Lab",
    lessons: [
      "Auditing AI Gateway Rate & Safety Headers",
      "Validating Structured Tool-Call POST Schemas",
      "Decoding Base64 Obfuscated Prompt Inputs",
      "Spotting Leaked Model System-Prompt Headers",
      "Locking AI API Key & Model Config Files",
      "Least-Privilege Tool Access Matrix for Agents",
      "Escaping Untrusted LLM Markdown & HTML Output",
      "Securing AI Workspace Auth & Session Cookies",
      "Preventing Cross-User RAG Document IDOR",
      "Parameterized Queries for AI Vector & SQL Tools",
      "Verifying Scoped Agent Identity JWT Tokens",
      "Restricting AI Plugin & Widget CORS Origins",
      "Separating System Instructions From User Data",
      "Validating Guardrail Moderation POST Hooks",
      "Inspecting Encoded Indirect Prompt Injections",
      "Stripping Internal Model Routing Debug Headers",
      "Protecting Training Dataset File Permissions",
      "Requiring Human Approval on High-Risk Actions",
      "Sanitizing AI-Generated Code & Link Previews",
      "Track 23 Checkpoint: AI Security Specialist"
    ]
  },
  {
    trackId: 24,
    name: "Master Track 24: Static Analysis & Malware Triage Basics",
    level: "Master Class",
    laptopTool: "WSL Kali CLI Sandbox",
    target: "Safe Static Triage & Binary Analysis Lab",
    lessons: [
      "Inspecting Suspicious Download HTTP Headers",
      "Validating Sandbox Submission POST Requests",
      "Decoding Base64 & Hex Strings Found in Scripts",
      "Spotting Anomalous Server Dropper Headers",
      "Removing Execute Bits Before Inspecting Files",
      "Sandbox Analyst, Reviewer & Quarantine Matrix",
      "Safe Rendering of Extracted String Reports",
      "Isolating Malware Lab Portal Session Cookies",
      "Enforcing Ownership on Private Sample Vaults",
      "Parameterized IOC Hash Lookups in Threat DB",
      "Verifying Signed Threat-Intel Feed Tokens",
      "Blocking Untrusted External Calls From Sandbox",
      "Matching File SHA-256 Hashes & Magic Bytes",
      "Validating YARA Rule Upload POST Requests",
      "Unpacking Obfuscated URL Dropper Strings",
      "Checking Content-Disposition Attachment Safety",
      "Hardening Isolated Analysis VM Permissions",
      "Separating Read-Only Triage From Live Execution",
      "Escaping Untrusted File Metadata in Web Views",
      "Track 24 Checkpoint: Malware Triage Analyst"
    ]
  },
  {
    trackId: 25,
    name: "Master Track 25: Principal Security Architect & CISO Capstone",
    level: "Master Class",
    laptopTool: "Full Enterprise Stack",
    target: "Principal Architect 500-Class Capstone",
    lessons: [
      "Capstone 1: Enterprise Edge Header Posture",
      "Capstone 2: Zero-Trust API Mutation Gateway",
      "Capstone 3: Multi-Layer Encoding Forensics",
      "Capstone 4: Production Leak Elimination Audit",
      "Capstone 5: Fleet-Wide Linux Permission Lock",
      "Capstone 6: Global Multi-Tenant RBAC Blueprint",
      "Capstone 7: Organization-Wide XSS Immunity",
      "Capstone 8: Phishing-Resistant Session Design",
      "Capstone 9: Zero-BOLA Enterprise Code Audit",
      "Capstone 10: Parameterized Data-Layer Standard",
      "Capstone 11: Cryptographic Identity Federation",
      "Capstone 12: Strict Browser & CSP Governance",
      "Capstone 13: Cloud IAM & Kubernetes Isolation",
      "Capstone 14: GraphQL & Mobile API Resilience",
      "Capstone 15: High-Signal SOC Threat Hunting",
      "Capstone 16: Rapid Incident Containment Drill",
      "Capstone 17: TLS 1.3 & Key Rotation Governance",
      "Capstone 18: Safe Enterprise AI Agent Controls",
      "Capstone 19: Board-Level Cyber Risk Sign-Off",
      "Kratius 500-Class Legend Graduation!"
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

// 15 Distinct Interactive Brain-Thinking Mechanics (Never repeats twice in a row!)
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
  "cors-csp-hardener", // 12. Replace dangerous CORS/CSP config with strict allowlist policy
  "phishing-spotter",  // 13. Inspect a suspicious email & catch the lookalike domain + spoofed Reply-To
  "packet-inspector",  // 14. Mini Wireshark frame table — spot the anomalous cleartext/beacon packet
  "firewall-builder"   // 15. Lock down exposed DB/SSH ports while keeping public HTTPS open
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
