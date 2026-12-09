export type RiskLevel = 'READ' | 'DEPLOY' | 'WRITE' | 'SENSITIVE' | 'DESTRUCTIVE';
export type McpGroup = 'Shared' | 'Deploy' | 'Database' | 'Env/Ops';
export type BlogCategory = 'Architecture' | 'AI & MCP' | 'Security' | 'Desktop & Rust';

export interface McpTool {
  name: string;
  group: McpGroup;
  scope: string;
  risk: RiskLevel;
  confirmation: 'Direct' | 'SHA-256 Two Step';
  summary: string;
  inputSchema: string;
}

export interface DockerServiceSpec {
  name: string;
  runtime: string;
  category: 'Core' | 'Edge & Tunnel' | 'Observability' | 'Security';
  cpuLimit: string;
  ramLimit: string;
  purpose: string;
  hardening: string;
}

export interface PipelineStage {
  id: string;
  label: string;
  duration: string;
  detail: string;
  safetyNote: string;
}

export interface SecurityLayer {
  step: string;
  title: string;
  mechanism: string;
  detail: string;
}

export interface DocBlock {
  type: 'paragraph' | 'heading' | 'code' | 'callout' | 'list' | 'mcp-table' | 'docker-table' | 'postgres-tables';
  id?: string;
  level?: 2 | 3;
  text?: string;
  language?: string;
  filename?: string;
  code?: string;
  variant?: 'note' | 'security' | 'proof';
  title?: string;
  items?: string[];
}

export interface DocPage {
  slug: string;
  section: string;
  title: string;
  kicker: string;
  description: string;
  blocks: DocBlock[];
}

export interface BlogArticle {
  slug: string;
  title: string;
  category: BlogCategory;
  readTime: string;
  date: string;
  featured?: boolean;
  excerpt: string;
  author: {
    name: string;
    role: string;
    url: string;
  };
  sections: {
    id: string;
    heading: string;
    paragraphs: string[];
    code?: {
      filename: string;
      language: string;
      content: string;
    };
    callout?: {
      variant: 'note' | 'security' | 'proof';
      title: string;
      body: string;
    };
  }[];
}

export const AUTHOR = {
  name: 'Yassine CHOURAICHI',
  role: 'Creator & Principal Engineer, DeployOS',
  url: 'https://www.yassinechouraichi.com',
  github: 'https://github.com/klake-01/deployos-web-builder',
} as const;

export const PROOF_METRICS = [
  {
    value: 3,
    suffix: '',
    label: 'Unified Interfaces',
    detail: 'Web (16 views), Windows Desktop (12 views), MCP Server & CLI',
  },
  {
    value: 16,
    suffix: '',
    label: 'MCP AI Tools',
    detail: 'Zod validated across 4 groups with SHA-256 human confirmation',
  },
  {
    value: 11,
    suffix: '',
    label: 'Docker Services',
    detail: 'Socketless Traefik, Cloudflare Tunnel & ~1.6 vCPU observability',
  },
  {
    value: 20,
    suffix: '',
    label: 'Postgres Tables',
    detail: '+ 12 JSONB collections & 5 managed user database engines',
  },
] as const;

export const MCP_TOOLS: McpTool[] = [
  // Shared (4)
  {
    name: 'deployos_list_projects',
    group: 'Shared',
    scope: 'projects:read',
    risk: 'READ',
    confirmation: 'Direct',
    summary: 'List all projects within the token allowlist alongside active release SHA and route health.',
    inputSchema: '{ status?: "running" | "failed" | "stopped", limit?: number }',
  },
  {
    name: 'deployos_get_project_status',
    group: 'Shared',
    scope: 'projects:read',
    risk: 'READ',
    confirmation: 'Direct',
    summary: 'Inspect active blue green container slot, health probe status, and last 3 cached images.',
    inputSchema: '{ projectId: string }',
  },
  {
    name: 'deployos_query_logs',
    group: 'Shared',
    scope: 'logs:read',
    risk: 'READ',
    confirmation: 'Direct',
    summary: 'Query structured container and reverse proxy logs from Loki with time window and severity filters.',
    inputSchema: '{ projectId: string, sinceMinutes?: number, filter?: string }',
  },
  {
    name: 'deployos_get_host_metrics',
    group: 'Shared',
    scope: 'metrics:read',
    risk: 'READ',
    confirmation: 'Direct',
    summary: 'Read real time Prometheus host CPU, RAM, disk, network, and CrowdSec WAF block counters.',
    inputSchema: '{ window?: "5m" | "1h" | "24h" }',
  },
  // Deploy (4)
  {
    name: 'deployos_deploy_git',
    group: 'Deploy',
    scope: 'deployments:write',
    risk: 'DEPLOY',
    confirmation: 'Direct',
    summary: 'Trigger a zero downtime blue green build from a Git branch, tag, or commit SHA.',
    inputSchema: '{ projectId: string, ref?: string, forceRebuild?: boolean }',
  },
  {
    name: 'deployos_deploy_archive',
    group: 'Deploy',
    scope: 'deployments:write',
    risk: 'DEPLOY',
    confirmation: 'Direct',
    summary: 'Upload and deploy a local .tar.gz source archive directly from Claude Code or Codex.',
    inputSchema: '{ projectId: string, archivePath: string, dockerfile?: string }',
  },
  {
    name: 'deployos_rollback_deployment',
    group: 'Deploy',
    scope: 'deployments:write',
    risk: 'DEPLOY',
    confirmation: 'SHA-256 Two Step',
    summary: 'Atomically switch Traefik YAML routing back to one of the last 3 locally cached healthy images.',
    inputSchema: '{ projectId: string, targetReleaseId: string, confirmToken?: string }',
  },
  {
    name: 'deployos_delete_project',
    group: 'Deploy',
    scope: 'projects:admin',
    risk: 'DESTRUCTIVE',
    confirmation: 'SHA-256 Two Step',
    summary: 'Permanently tear down containers, Traefik YAML routes, and project metadata.',
    inputSchema: '{ projectId: string, removeVolumes: boolean, confirmToken?: string }',
  },
  // Database (4)
  {
    name: 'deployos_list_databases',
    group: 'Database',
    scope: 'databases:read',
    risk: 'READ',
    confirmation: 'Direct',
    summary: 'List managed PostgreSQL, MySQL, MariaDB, Redis, and MongoDB instances attached to the account.',
    inputSchema: '{ engine?: "postgres" | "mysql" | "mariadb" | "redis" | "mongodb" }',
  },
  {
    name: 'deployos_query_database',
    group: 'Database',
    scope: 'databases:read',
    risk: 'READ',
    confirmation: 'Direct',
    summary: 'Run read only diagnostic SELECT queries inside a restricted transaction with row limits.',
    inputSchema: '{ databaseId: string, sql: string, maxRows?: number }',
  },
  {
    name: 'deployos_mutate_database',
    group: 'Database',
    scope: 'databases:write',
    risk: 'DESTRUCTIVE',
    confirmation: 'SHA-256 Two Step',
    summary: 'Execute schema migrations or DML mutations after cryptographic SHA-256 preview and human approval.',
    inputSchema: '{ databaseId: string, sql: string, reason: string, confirmToken?: string }',
  },
  {
    name: 'deployos_trigger_db_backup',
    group: 'Database',
    scope: 'databases:write',
    risk: 'WRITE',
    confirmation: 'Direct',
    summary: 'Create an on demand point in time logical dump and record its SHA-256 checksum in PostgreSQL.',
    inputSchema: '{ databaseId: string, label?: string }',
  },
  // Env/Ops (4)
  {
    name: 'deployos_list_env_keys',
    group: 'Env/Ops',
    scope: 'env:read',
    risk: 'SENSITIVE',
    confirmation: 'Direct',
    summary: 'Inspect environment variable key names and last rotated timestamps without exposing decrypted values.',
    inputSchema: '{ projectId: string }',
  },
  {
    name: 'deployos_set_env_vars',
    group: 'Env/Ops',
    scope: 'env:write',
    risk: 'SENSITIVE',
    confirmation: 'SHA-256 Two Step',
    summary: 'Upsert AES-256-GCM encrypted runtime secrets and schedule a graceful container reload.',
    inputSchema: '{ projectId: string, updates: Record<string, string>, confirmToken?: string }',
  },
  {
    name: 'deployos_manage_domains',
    group: 'Env/Ops',
    scope: 'domains:write',
    risk: 'WRITE',
    confirmation: 'SHA-256 Two Step',
    summary: 'Bind or update custom domains, TLS resolvers, and Traefik dynamic YAML routing rules.',
    inputSchema: '{ projectId: string, domains: string[], forceHttps?: boolean, confirmToken?: string }',
  },
  {
    name: 'deployos_restart_service',
    group: 'Env/Ops',
    scope: 'ops:write',
    risk: 'WRITE',
    confirmation: 'Direct',
    summary: 'Gracefully restart an application container and stream post restart health check telemetry.',
    inputSchema: '{ projectId: string, timeoutSeconds?: number }',
  },
];

export const CONFIRMATION_STEPS = [
  {
    step: '01',
    title: 'Scoped Tool Call',
    detail: 'AI agent invokes a mutating MCP tool with a dpos_ token scoped to explicit project allowlists.',
  },
  {
    step: '02',
    title: 'Payload Digest',
    detail: 'Server canonicalizes the Zod validated payload and hashes it with SHA-256 into mcp_confirmations.',
  },
  {
    step: '03',
    title: '10 Minute Preview Token',
    detail: 'Tool returns a human readable diff and single use confirmation ID with a strict 10 minute TTL.',
  },
  {
    step: '04',
    title: 'Human Approval',
    detail: 'Operator reviews the exact diff in Web UI or Windows Desktop and approves before expiry.',
  },
  {
    step: '05',
    title: 'Verified Commit & Audit',
    detail: 'Agent replays the token; server verifies the SHA-256 match and writes an append only audit_logs row.',
  },
] as const;

export const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: 'QUEUED',
    label: 'QUEUED',
    duration: '0.2s',
    detail: 'Deployment record created in PostgreSQL with commit metadata and build lock.',
    safetyNote: 'Production traffic remains pinned to the active healthy container.',
  },
  {
    id: 'CLONING',
    label: 'CLONING',
    duration: '1.8s',
    detail: 'Shallow Git checkout or local .tar.gz extraction inside an isolated build workspace.',
    safetyNote: 'Zero changes to running containers or host network routes.',
  },
  {
    id: 'BUILDING',
    label: 'BUILDING',
    duration: '18.4s',
    detail: 'OCI image built with cached layers; AES-256-GCM env_vars injected at runtime only.',
    safetyNote: 'If compilation fails here, pipeline aborts cleanly with zero downtime.',
  },
  {
    id: 'HEALTH_CHECK',
    label: 'HEALTH_CHECK',
    duration: '3.1s',
    detail: 'Candidate container boots on an internal port and must pass HTTP readiness probes.',
    safetyNote: 'Unhealthy candidates are terminated automatically before traffic switch.',
  },
  {
    id: 'SWITCHING',
    label: 'SWITCHING',
    duration: '0.1s',
    detail: 'Socketless Traefik v3.6 detects atomic YAML file rename and drains old connections.',
    safetyNote: 'Previous 3 images stay cached locally for instant one click rollback.',
  },
  {
    id: 'SUCCESS',
    label: 'SUCCESS',
    duration: 'Done',
    detail: 'SSE event broadcasts healthy status to Web Dashboard, Desktop App, and MCP clients.',
    safetyNote: 'Immutable audit_logs entry written with release SHA and actor ID.',
  },
];

export const SECURITY_LAYERS: SecurityLayer[] = [
  {
    step: 'Layer 01',
    title: 'Identity & Brute Force Lockout',
    mechanism: 'scrypt + 5 Fail Lockout + TOTP 2FA',
    detail: 'Salted scrypt password derivation paired with automatic 5 attempt lockout and optional RFC 6238 TOTP 2FA.',
  },
  {
    step: 'Layer 02',
    title: 'Authenticated Secret Storage',
    mechanism: 'AES-256-GCM Encryption at Rest',
    detail: 'All project env_vars and database credentials are encrypted with AES-256-GCM before hitting PostgreSQL.',
  },
  {
    step: 'Layer 03',
    title: 'Scoped Credential Architecture',
    mechanism: 'SHA-256 dpos_ Tokens + OS Keyring',
    detail: 'API tokens are stored strictly as SHA-256 hashes with project allowlists; Windows Desktop uses Credential Manager.',
  },
  {
    step: 'Layer 04',
    title: 'Multi Tenant IDOR Isolation',
    mechanism: 'account_id Enforcement + 404 Masking',
    detail: 'Every query scopes strictly by account_id and returns 404 NOT FOUND on mismatch to prevent resource enumeration.',
  },
  {
    step: 'Layer 05',
    title: 'Socketless Edge & Container Hardening',
    mechanism: 'Traefik v3.6 YAML Watch + no-new-privileges',
    detail: 'Traefik never mounts docker.sock, strips Authorization/Cookie/query strings from logs, and all 11 services enforce no-new-privileges:true.',
  },
  {
    step: 'Layer 06',
    title: 'Audit Trail & Behavioral WAF',
    mechanism: 'Append Only audit_logs + CrowdSec',
    detail: 'Every deployment and MCP mutation writes to append only audit_logs while CrowdSec blocks abusive traffic at the edge.',
  },
];

export const DOCKER_SERVICES: DockerServiceSpec[] = [
  {
    name: 'deployos',
    runtime: 'Node.js 22 + Express 4',
    category: 'Core',
    cpuLimit: '1.00 vCPU',
    ramLimit: '512 MB',
    purpose: 'Control plane API, React 19 UI host, SSE broker, and Streamable HTTP /mcp server.',
    hardening: 'no-new-privileges:true, non root user, scoped Docker GID',
  },
  {
    name: 'deployos-db',
    runtime: 'PostgreSQL 16 Alpine',
    category: 'Core',
    cpuLimit: '0.50 vCPU',
    ramLimit: '384 MB',
    purpose: 'Primary state store hosting 20 relational tables and 12 JSONB collections inside records.',
    hardening: 'Internal bridge network only, no host port published',
  },
  {
    name: 'deployos-proxy',
    runtime: 'Traefik v3.6 (Socketless)',
    category: 'Edge & Tunnel',
    cpuLimit: '0.40 vCPU',
    ramLimit: '192 MB',
    purpose: 'Atomic blue green reverse proxy watching read only YAML route definitions.',
    hardening: 'Zero docker.sock mount, strips Auth/Cookie/query strings',
  },
  {
    name: 'cloudflared',
    runtime: 'Cloudflare Tunnel Daemon',
    category: 'Edge & Tunnel',
    cpuLimit: '0.20 vCPU',
    ramLimit: '96 MB',
    purpose: 'Outbound only encrypted tunnel eliminating all open inbound ports on the VPS.',
    hardening: 'Optional --profile tunnel, read only root filesystem',
  },
  {
    name: 'prometheus',
    runtime: 'Prometheus TSDB',
    category: 'Observability',
    cpuLimit: '0.40 vCPU',
    ramLimit: '450 MB',
    purpose: '15 second metric scraping and short term retention for host and container telemetry.',
    hardening: 'Internal network only, bounded storage retention',
  },
  {
    name: 'node-exporter',
    runtime: 'Prometheus Node Exporter',
    category: 'Observability',
    cpuLimit: '0.10 vCPU',
    ramLimit: '48 MB',
    purpose: 'Host CPU, RAM, disk I/O, and filesystem usage metrics.',
    hardening: 'Read only proc/sys mounts, no-new-privileges:true',
  },
  {
    name: 'cadvisor',
    runtime: 'Google cAdvisor',
    category: 'Observability',
    cpuLimit: '0.20 vCPU',
    ramLimit: '128 MB',
    purpose: 'Per container CPU, memory, and network bandwidth accounting.',
    hardening: 'Read only cgroup access, internal scrape endpoint',
  },
  {
    name: 'blackbox',
    runtime: 'Blackbox Exporter',
    category: 'Observability',
    cpuLimit: '0.10 vCPU',
    ramLimit: '48 MB',
    purpose: 'Synthetic HTTP/TLS uptime and latency probing for deployed web apps.',
    hardening: 'no-new-privileges:true, stateless prober',
  },
  {
    name: 'loki',
    runtime: 'Grafana Loki',
    category: 'Observability',
    cpuLimit: '0.35 vCPU',
    ramLimit: '384 MB',
    purpose: 'Indexed, label based log aggregation backing the Web UI and deployos_query_logs.',
    hardening: 'Internal bridge only, structured retention compaction',
  },
  {
    name: 'alloy',
    runtime: 'Grafana Alloy Collector',
    category: 'Observability',
    cpuLimit: '0.25 vCPU',
    ramLimit: '220 MB',
    purpose: 'Lightweight container log shipper with PII redaction before Loki ingestion.',
    hardening: 'no-new-privileges:true, minimal label cardinality',
  },
  {
    name: 'crowdsec',
    runtime: 'CrowdSec Security Engine',
    category: 'Security',
    cpuLimit: '0.20 vCPU',
    ramLimit: '220 MB',
    purpose: 'Behavioral WAF and intrusion prevention inspecting Traefik access streams.',
    hardening: 'Community blocklists, automated bouncer integration',
  },
];

export const POSTGRES_TABLES = [
  'accounts',
  'users',
  'sessions',
  'totp_factors',
  'api_tokens',
  'projects',
  'deployments',
  'deployment_logs',
  'env_vars',
  'domains',
  'managed_databases',
  'database_backups',
  'webhooks',
  'webhook_deliveries',
  'mcp_confirmations',
  'audit_logs',
  'alert_rules',
  'alert_events',
  'records',
  'schema_migrations',
] as const;

export const QUICKSTART_TABS = [
  {
    id: 'compose',
    label: 'Docker Compose',
    filename: 'terminal · bash',
    description: 'Generate cryptographic secrets, auto detect your host DOCKER_GID, and boot all 11 services.',
    code: `# 1. Clone & generate cryptographic secrets (.env + auto detected DOCKER_GID)
git clone https://github.com/your-org/DepOS.git && cd DepOS
node scripts/generate-env.mjs --admin-email admin@yourdomain.com

# 2. Launch the complete stack
docker compose up -d --build`,
  },
  {
    id: 'tunnel',
    label: 'Cloudflare Tunnel',
    filename: 'terminal · zero open inbound ports',
    description: 'Attach cloudflared with the tunnel profile so your VPS exposes zero inbound firewall ports.',
    code: `# Add your Cloudflare Tunnel token to .env, then boot with --profile tunnel
echo "CLOUDFLARE_TUNNEL_TOKEN=eyJhIjoi..." >> .env

# Start DeployOS with outbound only Cloudflare Tunnel routing
docker compose --profile tunnel up -d --build

# Verify all 11 containers are healthy with no-new-privileges enabled
docker compose ps`,
  },
  {
    id: 'mcp',
    label: 'Connect Claude Code',
    filename: 'terminal · Streamable HTTP MCP',
    description: 'Connect Claude Code or Codex over Streamable HTTP /mcp with a scoped dpos_ bearer token.',
    code: `# 3. Connect Claude Code / Codex via Streamable HTTP MCP
claude mcp add --transport http deployos https://your-domain.com/mcp \\
  --header "Authorization: Bearer dpos_live_9f8a2c..."

# Verify all 16 Zod validated tools are registered
claude mcp list`,
  },
] as const;

export const ROADMAP_V1 = [
  '3 unified interfaces synced via real time SSE (Web 16 views, Windows Desktop 12 views, MCP Server)',
  '16 Zod validated MCP AI tools across 4 groups with SHA-256 two step confirmation (10 minute TTL)',
  'Zero downtime blue green swaps via socketless Traefik v3.6 YAML watch + last 3 image rollback cache',
  '11 service hardened Docker Compose stack with Prometheus, Loki, Alloy, cAdvisor, Blackbox & CrowdSec',
  '20 PostgreSQL tables + 12 JSONB collections + 5 managed user DB engines (Postgres, MySQL, MariaDB, Redis, MongoDB)',
  'Native Windows Desktop installer (3.86 MiB NSIS / 5.43 MiB MSI) with OS Credential Manager & SQLite WAL cache',
  'Verified test suite: 39/39 Vitest backend & security tests + 4/4 Rust desktop unit tests passing',
] as const;

export const ROADMAP_V2 = [
  'EV code signed Windows installers plus native macOS (.dmg) and Linux (.AppImage / .deb) builds',
  'Automated encrypted offsite backups to S3, Cloudflare R2, and Backblaze B2 with retention policies',
  'Multi node worker pairing for horizontal scaling across multiple VPS nodes from one control plane',
  'Enterprise OIDC & SAML SSO authentication alongside granular team role based access control',
  'Curated one click self hosted app templates with pre wired Traefik routes and backup hooks',
] as const;

export const DOC_SECTIONS = [
  'Getting Started',
  'Interfaces',
  'AI Native Operations',
  'Core Engine',
  'Platform & Security',
] as const;

export const DOC_PAGES: DocPage[] = [
  // Getting Started
  {
    slug: 'overview-positioning',
    section: 'Getting Started',
    title: 'Overview & Positioning',
    kicker: 'Getting Started',
    description: 'Why DeployOS exists, who it is built for, and how it trades operational bloat for predictability on a single $10 to $20 VPS.',
    blocks: [
      {
        type: 'paragraph',
        text: 'DeployOS is a self hosted, AI native deployment and monitoring platform created by Yassine CHOURAICHI. It is intentionally scoped for solo builders, indie SaaS founders, AI first dev teams, and small agencies who want to ship, inspect, and recover production web apps on their own $10 to $20 VPS without cloud bill shock or enterprise orchestration overhead.',
      },
      {
        type: 'callout',
        variant: 'note',
        title: 'Clear Architectural Positioning',
        text: 'DeployOS is not trying to replace Vercel or Coolify. Instead of sprawling multi cloud abstractions, DeployOS optimizes for one concrete workflow: predictable single VPS deployments, full stack observability inside ~1.6 vCPU / 1.5 GB RAM, and cryptographically guarded AI operations.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'three-unified-interfaces',
        text: 'Three Unified Interfaces, One Control Plane',
      },
      {
        type: 'list',
        items: [
          'Web Application (src/): React 19, Vite, and Tailwind CSS control plane offering 16 operational views for deployments, databases, logs, domains, and security.',
          'Windows Desktop Control Center (desktop/): Native Tauri v2 + Rust binary (3.86 MiB NSIS / 5.43 MiB MSI) with 12 views, Windows Credential Manager storage, and SQLite WAL offline caching.',
          'MCP Server & CLI (server/mcp/): Streamable HTTP (/mcp) and stdio bridge exposing 16 Zod validated tools to Claude Code, Codex, and custom agent loops.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        id: 'verified-test-coverage',
        text: 'Verified Engineering Baseline',
      },
      {
        type: 'callout',
        variant: 'proof',
        title: 'Source Verified v1.0 Test Suite',
        text: 'All core backend, IDOR isolation, AES-256-GCM encryption, and MCP confirmation flows are verified with 39/39 passing Vitest backend & security tests and 4/4 passing Rust desktop unit tests.',
      },
    ],
  },
  {
    slug: 'quickstart',
    section: 'Getting Started',
    title: '3 Step Quickstart',
    kicker: 'Getting Started',
    description: 'Go from a fresh Ubuntu or Debian VPS to a hardened, zero open port DeployOS stack connected to Claude Code in under five minutes.',
    blocks: [
      {
        type: 'heading',
        level: 2,
        id: 'prerequisites',
        text: 'Host Prerequisites',
      },
      {
        type: 'paragraph',
        text: 'DeployOS runs cleanly on a single Linux VPS with at least 2 vCPU and 4 GB RAM ($10 to $20/month), Docker Engine 24+, Docker Compose v2, and Node.js 22+ for the initial secret generator script.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'step-1-secrets',
        text: 'Step 1: Clone & Generate Cryptographic Secrets',
      },
      {
        type: 'code',
        language: 'bash',
        filename: 'terminal',
        code: `# Clone repository and bootstrap .env + auto detected DOCKER_GID
git clone https://github.com/your-org/DepOS.git && cd DepOS
node scripts/generate-env.mjs --admin-email admin@yourdomain.com`,
      },
      {
        type: 'paragraph',
        text: 'The bootstrap script generates 256 bit master encryption keys for AES-256-GCM env_vars storage, signs JWT/session secrets, configures PostgreSQL credentials, and detects the host DOCKER_GID automatically.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'step-2-launch',
        text: 'Step 2: Launch the 11 Service Stack',
      },
      {
        type: 'code',
        language: 'bash',
        filename: 'terminal',
        code: `# Boot core control plane, socketless Traefik, observability & CrowdSec
docker compose up -d --build

# Or enable outbound only Cloudflare Tunnel (zero open inbound ports)
docker compose --profile tunnel up -d --build`,
      },
      {
        type: 'heading',
        level: 2,
        id: 'step-3-mcp',
        text: 'Step 3: Connect Claude Code or Codex',
      },
      {
        type: 'code',
        language: 'bash',
        filename: 'terminal',
        code: `# Register the Streamable HTTP /mcp server with a scoped dpos_ token
claude mcp add --transport http deployos https://your-domain.com/mcp \\
  --header "Authorization: Bearer dpos_..."`,
      },
      {
        type: 'callout',
        variant: 'security',
        title: 'Token Scoping Reminder',
        text: 'Always issue dedicated dpos_ tokens per coding agent with explicit project allowlists. Never attach unrestricted admin credentials to autonomous sessions.',
      },
    ],
  },
  {
    slug: 'architecture-overview',
    section: 'Getting Started',
    title: 'Architecture Overview',
    kicker: 'Getting Started',
    description: 'How the Express 4 control plane, PostgreSQL 16 state store, socketless Traefik v3.6 proxy, and observability stack fit together.',
    blocks: [
      {
        type: 'paragraph',
        text: 'DeployOS follows a clean single host modular architecture. Every mutation flows through the Node.js 22 + Express 4 control plane (deployos), persists atomically to PostgreSQL 16 (deployos-db), emits an SSE update to connected browsers and Windows Desktop instances, and reconciles edge traffic by writing static YAML route manifests for socketless Traefik v3.6.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'control-plane-boundaries',
        text: 'Control Plane vs. Data Plane',
      },
      {
        type: 'list',
        items: [
          'Control Plane (deployos + deployos-db): Handles authentication, scrypt/TOTP verification, AES-256-GCM secret management, deployment orchestration, and MCP tool execution.',
          'Edge & Tunnel (deployos-proxy + cloudflared): Routes HTTPS traffic without mounting docker.sock and optionally removes all open inbound firewall ports.',
          'Observability & WAF (prometheus, node-exporter, cadvisor, blackbox, loki, alloy, crowdsec): Provides full metrics, logs, synthetic probes, and behavioral intrusion blocking within ~1.6 vCPU / 1.5 GB RAM.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        id: 'state-synchronization',
        text: 'Real Time State Synchronization',
      },
      {
        type: 'paragraph',
        text: 'Rather than polling dozens of endpoints, DeployOS streams deployment transitions, host CPU/RAM telemetry, and pending MCP confirmation requests over Server Sent Events (SSE) on a 3 second cadence. Whether a deployment is triggered from GitHub webhooks, the Web UI, or Claude Code via /mcp, every connected client reflects the exact same state immediately.',
      },
    ],
  },

  // Interfaces
  {
    slug: 'web-control-plane',
    section: 'Interfaces',
    title: 'Web Control Plane (16 Views)',
    kicker: 'Interfaces',
    description: 'A fast React 19 + Vite + Tailwind web interface covering deployments, managed databases, logs, metrics, and MCP approvals.',
    blocks: [
      {
        type: 'paragraph',
        text: 'Located in src/, the DeployOS Web Application provides 16 purpose built operational views designed for fast triage and zero friction deployments from any browser.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'core-views',
        text: '16 Operational Views',
      },
      {
        type: 'list',
        items: [
          'Overview Dashboard: Live host CPU, RAM, disk, running app health, Cloudflare Tunnel status, and recent audit events.',
          'Projects & Deployments: Git webhook status, live build logs, blue green slot indicators, and one click rollback across the last 3 cached images.',
          'Managed Databases: Provisioning and backup management for PostgreSQL, MySQL, MariaDB, Redis, and MongoDB.',
          'Observability & WAF: Embedded Prometheus metrics, Loki log explorer, Blackbox uptime probes, and CrowdSec block history.',
          'MCP Inspector & Approvals: Scoped dpos_ token minting, project allowlists, and real time SHA-256 confirmation queue.',
          'Security & Audit: TOTP 2FA enrollment, active session management, and filterable append only audit_logs.',
        ],
      },
    ],
  },
  {
    slug: 'windows-desktop',
    section: 'Interfaces',
    title: 'Windows Desktop (Tauri v2)',
    kicker: 'Interfaces',
    description: 'A 3.86 MiB native Rust + Tauri v2 control center with OS Credential Manager security and SQLite WAL offline caching.',
    blocks: [
      {
        type: 'paragraph',
        text: 'Built in desktop/ with Tauri v2 and Rust, the Windows Desktop Control Center delivers 12 focused views in a tiny native package: 3.86 MiB NSIS installer or 5.43 MiB MSI package, eliminating the multi hundred megabyte RAM tax of Electron apps.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'credential-security',
        text: 'Zero Secrets on Disk',
      },
      {
        type: 'callout',
        variant: 'security',
        title: 'Windows Credential Manager + SQLite WAL',
        text: 'Scoped dpos_ bearer tokens are stored exclusively inside Windows Credential Manager via the Rust keyring crate. The local SQLite WAL cache persists non sensitive topology and metrics snapshots for instant offline startup, and zero secrets are ever written to SQLite.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'rust-verification',
        text: 'Verified Native Reliability',
      },
      {
        type: 'paragraph',
        text: 'Core desktop state transitions, keyring bindings, and SSE reconnection logic are covered by 4/4 passing Rust unit tests. Desktop instances receive live 3 second SSE metric frames and native toast notifications whenever an AI agent requests SHA-256 mutation approval.',
      },
    ],
  },
  {
    slug: 'realtime-sse-sync',
    section: 'Interfaces',
    title: 'Real Time SSE Sync',
    kicker: 'Interfaces',
    description: 'Unified 3 second telemetry and event streaming keeping Web, Windows Desktop, and MCP approval queues in lockstep.',
    blocks: [
      {
        type: 'paragraph',
        text: 'DeployOS uses standard HTTP Server Sent Events (SSE) rather than complex WebSocket brokers. SSE works transparently through Cloudflare Tunnel and socketless Traefik v3.6 without custom upgrade headers or sticky session state.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'event-channels',
        text: 'Streamed Event Channels',
      },
      {
        type: 'code',
        language: 'json',
        filename: 'sse-frame-example.json',
        code: `{
  "event": "host.telemetry",
  "intervalMs": 3000,
  "data": {
    "cpuPercent": 21.9,
    "ramPercent": 41.1,
    "diskPercent": 34.6,
    "runningApps": 4,
    "tunnel": "connected",
    "pendingConfirmations": 1
  }
}`,
      },
      {
        type: 'paragraph',
        text: 'When a client disconnects temporarily, EventSource automatically resumes with exponential backoff while the Windows Desktop app hydrates from its local SQLite WAL cache until the live stream reconnects.',
      },
    ],
  },

  // AI Native Operations
  {
    slug: 'mcp-server-setup',
    section: 'AI Native Operations',
    title: 'MCP Server Setup (/mcp)',
    kicker: 'AI Native Operations',
    description: 'Configure DeployOS Streamable HTTP /mcp or the stdio bridge for Claude Code, Codex, and custom LLM workflows.',
    blocks: [
      {
        type: 'paragraph',
        text: 'The DeployOS MCP server lives inside server/mcp/ and implements the Model Context Protocol over Streamable HTTP (/mcp) as well as a local stdio bridge for CLI first agent runners.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'minting-scoped-tokens',
        text: '1. Mint a Scoped dpos_ Token',
      },
      {
        type: 'paragraph',
        text: 'Create an API token inside the Web UI or Desktop Control Center. Every token starts with the dpos_ prefix, is hashed via SHA-256 before database storage, and enforces both granular scopes (e.g., projects:read, deployments:write) and an explicit project allowlist.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'registering-clients',
        text: '2. Connect Claude Code or Codex',
      },
      {
        type: 'code',
        language: 'bash',
        filename: 'claude-code-setup.sh',
        code: `# Streamable HTTP transport (recommended for remote VPS)
claude mcp add --transport http deployos https://your-domain.com/mcp \\
  --header "Authorization: Bearer dpos_your_scoped_token"

# Optional local stdio bridge
DEPLOYOS_URL=https://your-domain.com \\
DEPLOYOS_TOKEN=dpos_your_scoped_token \\
node server/mcp/stdio-bridge.mjs`,
      },
    ],
  },
  {
    slug: 'mcp-16-tool-reference',
    section: 'AI Native Operations',
    title: 'Complete 16 Tool Reference',
    kicker: 'AI Native Operations',
    description: 'All 16 Zod validated MCP tools organized across Shared, Deploy, Database, and Env/Ops with scopes, risk levels, and confirmation rules.',
    blocks: [
      {
        type: 'paragraph',
        text: 'Every MCP tool validates arguments strictly through Zod schemas before touching Docker, Traefik YAML manifests, or PostgreSQL. Risk classifications clearly separate read only inspection from mutating or destructive operations.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'complete-tool-matrix',
        text: '16 Tool Operational Matrix',
      },
      {
        type: 'mcp-table',
      },
      {
        type: 'callout',
        variant: 'security',
        title: 'Strict Allowlist & IDOR Enforcement',
        text: 'Even if an AI agent guesses a valid projectId belonging to another account or outside its token allowlist, the MCP router rejects the call with 404 NOT FOUND so unauthorized resources can never be enumerated.',
      },
    ],
  },
  {
    slug: 'sha256-safety-protocol',
    section: 'AI Native Operations',
    title: 'Two Step SHA-256 Safety Protocol',
    kicker: 'AI Native Operations',
    description: 'How mcp_confirmations binds high risk AI tool payloads with SHA-256 digests and a 10 minute TTL before execution.',
    blocks: [
      {
        type: 'paragraph',
        text: 'Giving an AI coding agent raw SSH keys turns a hallucinated flag into a production outage. DeployOS replaces raw shell access with a cryptographic two step human confirmation protocol stored in the mcp_confirmations PostgreSQL table.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'protocol-sequence',
        text: 'How Cryptographic Binding Works',
      },
      {
        type: 'list',
        items: [
          'Step 1 (Preview Call): Agent calls a high risk tool such as deployos_mutate_database without a confirmToken.',
          'Step 2 (Canonical Digest): Server canonicalizes the Zod validated payload and computes sha256(account_id + tool_name + canonical_json).',
          'Step 3 (10 Minute TTL Record): Server inserts a pending row into mcp_confirmations with a 10 minute expiration timestamp and returns a preview summary + confirmation ID.',
          'Step 4 (Human Verification): Operator inspects the exact SQL or secret diff in the Web Dashboard or Windows Desktop app and clicks Approve.',
          'Step 5 (Bound Execution): Agent replays the call with confirmToken. If even a single byte of the payload changed since preview, the SHA-256 digest mismatch aborts execution.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        id: 'confirmation-payload-example',
        text: 'Protocol Wire Example',
      },
      {
        type: 'code',
        language: 'json',
        filename: 'mcp-confirmation-response.json',
        code: `{
  "status": "CONFIRMATION_REQUIRED",
  "confirmationId": "cnf_8a1e4d92",
  "payloadSha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4",
  "expiresInSeconds": 600,
  "risk": "DESTRUCTIVE",
  "preview": "ALTER TABLE invoices ADD COLUMN tax_cents INTEGER NOT NULL DEFAULT 0;"
}`,
      },
      {
        type: 'callout',
        variant: 'proof',
        title: 'Immutable Audit Trail',
        text: 'Both the preview request and the approved commit are recorded as append only rows in audit_logs, capturing the dpos_ token ID, approving user ID, SHA-256 digest, and execution outcome.',
      },
    ],
  },

  // Core Engine
  {
    slug: 'zero-downtime-deployments',
    section: 'Core Engine',
    title: 'Zero Downtime Deployments',
    kicker: 'Core Engine',
    description: 'Walk through the 6 state deployment pipeline from QUEUED to SUCCESS with guaranteed live traffic isolation on build failures.',
    blocks: [
      {
        type: 'paragraph',
        text: 'DeployOS executes every release through an explicit, observable state machine: QUEUED → CLONING → BUILDING → HEALTH_CHECK → SWITCHING → SUCCESS. Live production traffic is never interrupted during builds or failed startups.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'supported-sources',
        text: 'Three Deployment Sources',
      },
      {
        type: 'list',
        items: [
          'Git Webhooks: Automatic builds triggered by HMAC verified GitHub push events.',
          'Prebuilt OCI Images: Pull pinned container tags directly from private or public registries.',
          'Local .tar.gz via MCP: Push a local workspace snapshot directly from Claude Code or Codex using deployos_deploy_archive.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        id: 'readiness-gating',
        text: 'Health Check Gating',
      },
      {
        type: 'paragraph',
        text: 'Before Traefik learns about a new container, DeployOS starts the candidate container on an internal bridge network and polls its configured readiness endpoint. Only after consecutive 2xx responses does DeployOS write the updated Traefik YAML route file.',
      },
    ],
  },
  {
    slug: 'blue-green-rollbacks',
    section: 'Core Engine',
    title: 'Blue Green Rollbacks',
    kicker: 'Core Engine',
    description: 'Instant traffic reversal backed by atomic YAML route swapping and a local cache of the last 3 healthy images.',
    blocks: [
      {
        type: 'paragraph',
        text: 'Every project retains its last 3 verified Docker images locally on the VPS. If a newly deployed release exhibits elevated error rates in Loki or Blackbox probes, rolling back requires zero image rebuilds.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'atomic-swap',
        text: 'Atomic Traefik YAML Route Swap',
      },
      {
        type: 'code',
        language: 'yaml',
        filename: '/etc/traefik/dynamic/project-api.yml',
        code: `http:
  routers:
    billing-api:
      rule: "Host(\`api.example.com\`)"
      service: billing-api-green
      entryPoints: ["websecure"]
  services:
    billing-api-green:
      loadBalancer:
        servers:
          - url: "http://billing-api-rel-42:8080"`,
      },
      {
        type: 'paragraph',
        text: 'DeployOS writes the rollback manifest to a temporary file and atomically renames it into the read only watch directory mounted by deployos-proxy. Traffic flips back to the known good image in milliseconds.',
      },
    ],
  },
  {
    slug: 'github-webhooks',
    section: 'Core Engine',
    title: 'GitHub Webhooks',
    kicker: 'Core Engine',
    description: 'HMAC-SHA256 verified push triggers with branch filtering, delivery logs, and replay protection.',
    blocks: [
      {
        type: 'paragraph',
        text: 'Connect any GitHub repository to trigger automated blue green deployments on push. DeployOS generates a per project webhook secret stored encrypted via AES-256-GCM and validates the X-Hub-Signature-256 header using constant time comparison.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'delivery-auditing',
        text: 'Delivery Auditing & Deduplication',
      },
      {
        type: 'paragraph',
        text: 'Every inbound delivery is stored in webhook_deliveries with its X-GitHub-Delivery UUID to prevent duplicate replay builds. Non matching branches are acknowledged with 202 Accepted and logged cleanly without queueing unnecessary builds.',
      },
    ],
  },

  // Platform & Security
  {
    slug: 'defense-in-depth',
    section: 'Platform & Security',
    title: 'Defense in Depth Security',
    kicker: 'Platform & Security',
    description: 'All 6 security layers protecting credentials, multi tenant boundaries, edge routing, and container isolation.',
    blocks: [
      {
        type: 'paragraph',
        text: 'Self hosting on a public VPS demands secure by default architecture rather than optional hardening guides. DeployOS ships with six interlocking defense layers enabled out of the box.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'six-security-layers',
        text: 'The 6 Security Layers',
      },
      {
        type: 'list',
        items: [
          '1. scrypt salted password hashing + 5 fail brute force lockout + optional TOTP 2FA.',
          '2. AES-256-GCM authenticated encryption for all env_vars and stored secrets.',
          '3. SHA-256 hashed scoped API tokens (dpos_...) + native Windows Credential Manager (keyring).',
          '4. Strict multi tenant account_id IDOR isolation returning 404 NOT FOUND to prevent resource enumeration.',
          '5. Socketless Traefik v3.6 (read only YAML watch, strips Authorization, Cookie, and query strings from access logs) + no-new-privileges:true on all 11 containers.',
          '6. Append only audit_logs in PostgreSQL + CrowdSec behavioral WAF.',
        ],
      },
      {
        type: 'callout',
        variant: 'security',
        title: 'Why Socketless Traefik Matters',
        text: 'Mounting /var/run/docker.sock into a public facing reverse proxy gives any proxy compromise root equivalent control over the host. DeployOS completely removes docker.sock from deployos-proxy and drives routing solely via read only YAML files.',
      },
    ],
  },
  {
    slug: 'postgresql-schema',
    section: 'Platform & Security',
    title: 'PostgreSQL Schema (20 Tables)',
    kicker: 'Platform & Security',
    description: 'Relational data model covering 20 PostgreSQL 16 tables, 12 JSONB collections in records, and 5 managed user database engines.',
    blocks: [
      {
        type: 'paragraph',
        text: 'DeployOS stores all operational state inside a dedicated PostgreSQL 16 instance (deployos-db). The schema combines 20 strongly typed relational tables with 12 flexible JSONB collections inside the records table for extensible metadata and snapshots.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'twenty-tables',
        text: '20 Core PostgreSQL Tables',
      },
      {
        type: 'postgres-tables',
      },
      {
        type: 'heading',
        level: 2,
        id: 'managed-user-databases',
        text: '5 Managed User Database Engines',
      },
      {
        type: 'paragraph',
        text: 'Beyond its internal deployos-db instance, DeployOS provisions and manages isolated user databases across five engines: PostgreSQL, MySQL, MariaDB, Redis, and MongoDB, each bound to internal Docker networks with automated backup checksums.',
      },
    ],
  },
  {
    slug: 'docker-stack-budgets',
    section: 'Platform & Security',
    title: '11 Service Docker Stack & Budgets',
    kicker: 'Platform & Security',
    description: 'Exact CPU and RAM budgets across all 11 containers so full stack observability fits comfortably inside ~1.6 vCPU and 1.5 GB RAM.',
    blocks: [
      {
        type: 'paragraph',
        text: 'DeployOS enforces explicit container resource caps across its 11 service Docker Compose topology. The combined observability and WAF layer (Prometheus, Node Exporter, cAdvisor, Blackbox, Loki, Alloy, and CrowdSec) operates within ~1.6 vCPU and 1.5 GB RAM, leaving generous headroom for production workloads on a $10 to $20 VPS.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'service-budget-table',
        text: '11 Service Resource & Hardening Matrix',
      },
      {
        type: 'docker-table',
      },
    ],
  },
  {
    slug: 'disaster-recovery',
    section: 'Platform & Security',
    title: 'Disaster Recovery & Upgrades',
    kicker: 'Platform & Security',
    description: 'Backing up the AES-256-GCM master key, PostgreSQL dumps, and performing safe zero surprise control plane upgrades.',
    blocks: [
      {
        type: 'paragraph',
        text: 'Because DeployOS keeps all control plane state in PostgreSQL 16 and encrypted secrets keyed from .env, migrating to a fresh VPS or recovering from host failure takes only two artifacts: your .env master key file and a logical pg_dump backup.',
      },
      {
        type: 'heading',
        level: 2,
        id: 'backup-command',
        text: 'Snapshot & Restore Procedure',
      },
      {
        type: 'code',
        language: 'bash',
        filename: 'backup-restore.sh',
        code: `# Create a compressed PostgreSQL snapshot of deployos-db
docker compose exec -T deployos-db pg_dump -U deployos -Fc deployos > deployos-$(date +%F).dump

# Upgrade DeployOS control plane safely without interrupting user containers
git pull origin main
docker compose up -d --build deployos`,
      },
      {
        type: 'callout',
        variant: 'note',
        title: 'Planned V2 Offsite Automation',
        text: 'Automated scheduled uploads to S3, Cloudflare R2, and Backblaze B2 are planned for DeployOS V2. In V1.0, use cron or systemd timers with encrypted restic/rclone targets.',
      },
    ],
  },
];

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'safe-16-tool-mcp-server-sha256-two-step-confirmation',
    title: 'Designing a Safe 16 Tool MCP Server with SHA-256 Two Step Confirmation',
    category: 'AI & MCP',
    readTime: '6 min read',
    date: 'December 2026',
    featured: true,
    excerpt: 'Why AI coding agents should never hold raw SSH keys, and how DeployOS binds mutating MCP payloads with SHA-256 digests, a 10 minute TTL, and append only audit_logs.',
    author: {
      name: AUTHOR.name,
      role: AUTHOR.role,
      url: AUTHOR.url,
    },
    sections: [
      {
        id: 'why-not-raw-ssh',
        heading: 'Why Raw SSH Is the Wrong Interface for AI Agents',
        paragraphs: [
          'Most developers experimenting with AI assisted ops start by handing Claude Code or an autonomous script an SSH key or root Docker access. It works right up until a misunderstood migration flag drops a table or leaks production environment variables into a model transcript.',
          'DeployOS replaces unconstrained shell access with a dedicated Streamable HTTP MCP server (/mcp) exposing exactly 16 Zod validated tools across four groups: Shared, Deploy, Database, and Env/Ops. Every token uses the dpos_ prefix, is stored strictly as a SHA-256 hash, and is restricted to an explicit project allowlist.',
        ],
      },
      {
        id: 'two-step-sha256',
        heading: 'Cryptographic Two Step Confirmation in mcp_confirmations',
        paragraphs: [
          'Read operations like deployos_query_logs or deployos_get_host_metrics execute immediately so agents can diagnose production incidents in seconds. Destructive and sensitive operations, including deployos_mutate_database, deployos_set_env_vars, and deployos_delete_project, never execute on the first call.',
          'Instead, DeployOS canonicalizes the Zod validated arguments, computes a SHA-256 digest bound to the account_id and tool name, and stores a pending record in mcp_confirmations with a strict 10 minute TTL. The operator reviews the exact diff in the Web UI or Windows Desktop Control Center before approving.',
        ],
        code: {
          filename: 'server/mcp/confirmation.ts',
          language: 'typescript',
          content: `export function computePayloadDigest(
  accountId: string,
  toolName: string,
  canonicalPayload: string
): string {
  return createHash('sha256')
    .update(\`\${accountId}:\${toolName}:\${canonicalPayload}\`)
    .digest('hex');
}

// Replayed calls must match the exact SHA-256 digest within the 10 minute TTL
if (record.payload_sha256 !== incomingDigest || record.expires_at < now) {
  throw new McpError('CONFIRMATION_MISMATCH_OR_EXPIRED', 409);
}`,
        },
      },
      {
        id: 'immutable-audit-logs',
        heading: 'Append Only audit_logs for Every Mutation',
        paragraphs: [
          'Once a human approves the preview and the agent replays the confirmation token, DeployOS executes the mutation inside the account_id boundary and appends an immutable row to audit_logs. Every entry captures the scoped token fingerprint, approving human identity, SHA-256 digest, and outcome.',
        ],
        callout: {
          variant: 'proof',
          title: 'Verified in CI',
          body: 'Payload tampering, expired 10 minute TTLs, cross tenant IDOR attempts (404 NOT FOUND), and missing scopes are continuously validated inside DeployOS’s 39/39 Vitest backend & security test suite.',
        },
      },
    ],
  },
  {
    slug: 'zero-open-inbound-ports-socketless-traefik-cloudflare-tunnel',
    title: 'Zero Open Inbound Ports: Socketless Traefik v3.6 + Cloudflare Tunnel',
    category: 'Security',
    readTime: '5 min read',
    date: 'November 2026',
    excerpt: 'How DeployOS eliminates exposed VPS ports, removes Docker socket mounts from the reverse proxy, and swaps production routes atomically via read only YAML files.',
    author: {
      name: AUTHOR.name,
      role: AUTHOR.role,
      url: AUTHOR.url,
    },
    sections: [
      {
        id: 'docker-sock-risk',
        heading: 'The Hidden Risk of Mounting docker.sock in Edge Proxies',
        paragraphs: [
          'Traditional self hosted PaaS setups mount /var/run/docker.sock directly into Traefik or Nginx proxy generators so labels can auto configure routes. While convenient, exposing the Docker daemon socket to an internet facing proxy expands your blast radius to full root access on the host.',
          'DeployOS runs Traefik v3.6 completely socketless. The deployos-proxy container never sees docker.sock and runs with no-new-privileges:true alongside all 10 sibling containers.',
        ],
      },
      {
        id: 'atomic-yaml-routing',
        heading: 'Atomic YAML Route Swaps & Header Stripping',
        paragraphs: [
          'When a candidate container passes its HEALTH_CHECK stage, the DeployOS control plane writes a clean Traefik dynamic YAML manifest and atomically renames it into a directory mounted read only into deployos-proxy. Traefik reloads routes with zero dropped connections.',
          'Access logs emitted by Traefik automatically strip Authorization headers, Cookie headers, and URL query strings before Grafana Alloy forwards them to Loki, ensuring bearer tokens and magic links never leak into log storage.',
        ],
        code: {
          filename: 'docker-compose.yml (excerpt)',
          language: 'yaml',
          content: `deployos-proxy:
  image: traefik:v3.6
  security_opt:
    - no-new-privileges:true
  volumes:
    - ./traefik/dynamic:/etc/traefik/dynamic:ro
  command:
    - "--providers.file.directory=/etc/traefik/dynamic"
    - "--providers.file.watch=true"
    - "--accesslog.fields.headers.names.Authorization=drop"
    - "--accesslog.fields.headers.names.Cookie=drop"`,
        },
      },
      {
        id: 'cloudflare-tunnel-zero-ports',
        heading: 'Closing Ports 80, 443, and 22 with cloudflared',
        paragraphs: [
          'Booting the stack with docker compose --profile tunnel up -d --build attaches cloudflared to the internal proxy network. All ingress flows over outbound only encrypted tunnels, letting you lock down your VPS firewall to zero open inbound ports while CrowdSec inspects edge traffic for behavioral anomalies.',
        ],
        callout: {
          variant: 'security',
          title: 'Zero Inbound Attack Surface',
          body: 'With --profile tunnel active, port scanners probing your VPS IPv4 address receive nothing: no exposed SSH banner, no direct origin IP bypass, and no unauthenticated management port.',
        },
      },
    ],
  },
  {
    slug: 'native-windows-control-center-tauri-v2-rust',
    title: 'Why We Built a 3.86 MiB Native Windows Control Center with Tauri v2 and Rust',
    category: 'Desktop & Rust',
    readTime: '5 min read',
    date: 'November 2026',
    excerpt: 'Storing dpos_ tokens exclusively in Windows Credential Manager, caching topology in SQLite WAL with zero secrets on disk, and syncing live telemetry over 3 second SSE.',
    author: {
      name: AUTHOR.name,
      role: AUTHOR.role,
      url: AUTHOR.url,
    },
    sections: [
      {
        id: 'beyond-browser-tabs',
        heading: 'Why a Dedicated Desktop App Beats 14 Lost Browser Tabs',
        paragraphs: [
          'When an AI agent triggers a database mutation or a deployment enters HEALTH_CHECK, you should not have to hunt through browser tabs to inspect the diff. We built desktop/ in Tauri v2 and Rust to give operators a fast, frameless Windows Control Center with 12 views that stays light enough to run all day.',
          'By compiling native Rust commands and using the system WebView2 runtime, the finished installers weigh just 3.86 MiB (NSIS) and 5.43 MiB (MSI), a fraction of an Electron bundle.',
        ],
      },
      {
        id: 'keyring-and-sqlite-wal',
        heading: 'Windows Credential Manager + Zero Secret SQLite WAL',
        paragraphs: [
          'Desktop developer tools frequently store plaintext tokens inside ~/.config JSON files. DeployOS refuses to write credentials to disk: the Rust backend stores and retrieves dpos_ tokens exclusively via Windows Credential Manager using the keyring crate.',
          'For instant startup and offline inspection, non sensitive project metadata and recent metric frames are cached in a local SQLite database configured in WAL mode. Even if someone copies the SQLite file, zero secrets or env_vars exist inside it.',
        ],
        code: {
          filename: 'desktop/src-tauri/src/keyring.rs',
          language: 'rust',
          content: `use keyring::Entry;

pub fn store_scoped_token(profile: &str, token: &str) -> Result<(), String> {
    let entry = Entry::new("deployos-desktop", profile)
        .map_err(|e| e.to_string())?;
    entry.set_password(token).map_err(|e| e.to_string())
}`,
        },
      },
      {
        id: 'three-second-sse',
        heading: '3 Second SSE Synchronization & Native Approvals',
        paragraphs: [
          'The desktop control center subscribes to the exact same 3 second SSE telemetry stream used by the Web Dashboard. Host CPU, RAM, disk, and MCP confirmation badges update live with minimal CPU footprint, backed by 4/4 passing Rust unit tests covering state parsing and storage safety.',
        ],
      },
    ],
  },
  {
    slug: 'full-stack-observability-10-dollar-vps-resource-budgeting',
    title: 'Full Stack Observability on a $10 VPS: Resource Budgeting Prometheus, Loki, and CrowdSec',
    category: 'Architecture',
    readTime: '4 min read',
    date: 'October 2026',
    excerpt: 'How DeployOS fits 11 production Docker services, including Prometheus, Loki, Alloy, cAdvisor, Blackbox, and CrowdSec, inside ~1.6 vCPU and 1.5 GB RAM.',
    author: {
      name: AUTHOR.name,
      role: AUTHOR.role,
      url: AUTHOR.url,
    },
    sections: [
      {
        id: 'the-observability-tax',
        heading: 'Solving the Self Hosted Observability Tax',
        paragraphs: [
          'Many self hosted platforms either ship zero observability, leaving you running docker logs over SSH at 2 AM, or bolt on unconfigured telemetry suites that devour 6 GB of RAM before you deploy your first app.',
          'DeployOS treats observability as a budgeted systems engineering problem. Every one of our 11 Docker services ships with explicit CPU and memory caps so Prometheus, Node Exporter, cAdvisor, Blackbox, Loki, Alloy, and CrowdSec stay inside a combined ~1.6 vCPU and 1.5 GB RAM envelope.',
        ],
      },
      {
        id: 'cardinality-and-retention',
        heading: 'Taming Label Cardinality and Scrape Intervals',
        paragraphs: [
          'The secret to low memory Prometheus and Loki on a $10 to $20 VPS is disciplined label cardinality and sensible scrape intervals. Alloy strips high cardinality request parameters before shipping logs to Loki, while Prometheus scrapes cAdvisor and Node Exporter on tuned 15 second intervals with bounded local TSDB retention.',
        ],
        code: {
          filename: 'observability/prometheus.yml',
          language: 'yaml',
          content: `global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: 'node-exporter'
    static_configs: [{ targets: ['node-exporter:9100'] }]
  - job_name: 'cadvisor'
    static_configs: [{ targets: ['cadvisor:8080'] }]
  - job_name: 'blackbox-http'
    metrics_path: /probe
    params: { module: [http_2xx] }`,
        },
      },
      {
        id: 'unified-mcp-telemetry',
        heading: 'Closing the Loop with AI Diagnostics',
        paragraphs: [
          'Because metrics and structured logs live locally inside Prometheus and Loki, both human operators and MCP agents can query them via deployos_get_host_metrics and deployos_query_logs. When latency spikes or a container restarts, your AI coding assistant inspects the exact telemetry window without ever needing SSH access.',
        ],
        callout: {
          variant: 'note',
          title: 'Predictable VPS Headroom',
          body: 'On a standard 4 vCPU / 8 GB VPS (~$12 to $20/mo), DeployOS leaves over 60% of host capacity strictly reserved for your production web apps and managed databases.',
        },
      },
    ],
  },
];
