import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  AUTHOR,
  BLOG_ARTICLES,
  DOCKER_SERVICES,
  DOC_PAGES,
  MCP_TOOLS,
  PIPELINE_STAGES,
  PROOF_METRICS,
  SECURITY_LAYERS,
  type DocBlock,
} from '../src/data/deployos.ts';

export const PRODUCTION_ORIGIN = 'https://deployos.yassinechouraichi.com';

function resolveSiteOrigin(): string {
  const raw = (process.env.SITE_URL || process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (raw.startsWith('https://') && !raw.includes('localhost')) {
    return raw;
  }
  return PRODUCTION_ORIGIN;
}

function xmlEscape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const BLOG_LASTMOD_BY_SLUG: Record<string, string> = {
  'safe-16-tool-mcp-server-sha256-two-step-confirmation': '2026-12-04',
  'zero-open-inbound-ports-socketless-traefik-cloudflare-tunnel': '2026-11-26',
  'native-windows-control-center-tauri-v2-rust': '2026-11-12',
  'full-stack-observability-10-dollar-vps-resource-budgeting': '2026-10-18',
};

const DOC_SECTION_LASTMOD: Record<string, string> = {
  'Getting Started': '2026-12-08',
  Interfaces: '2026-12-06',
  'AI Native Operations': '2026-12-07',
  'Core Engine': '2026-12-05',
  'Platform & Security': '2026-12-07',
};

export function buildRobotsTxt(origin: string): string {
  return [
    '# DeployOS Web Platform & Documentation - Robots Policy',
    `# Canonical Host: ${origin}`,
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /my-admin-deployos',
    '',
    '# AI Search & Coding Assistants (Welcome on Public Docs, Blog & Product Overview)',
    'User-agent: GPTBot',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /my-admin-deployos',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /my-admin-deployos',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /my-admin-deployos',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /my-admin-deployos',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /my-admin-deployos',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /my-admin-deployos',
    '',
    'User-agent: Applebot-Extended',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /my-admin-deployos',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    `# LLM Documentation Index: ${origin}/llms.txt`,
    `# LLM Full Technical Corpus: ${origin}/llms-full.txt`,
    '',
  ].join('\n');
}

export function buildSitemapXml(origin: string): string {
  const entries: Array<{ loc: string; lastmod: string }> = [
    { loc: `${origin}/`, lastmod: '2026-12-09' },
    ...DOC_PAGES.map((doc) => ({
      loc: `${origin}/docs/${doc.slug}`,
      lastmod: DOC_SECTION_LASTMOD[doc.section] || '2026-12-07',
    })),
    { loc: `${origin}/blog`, lastmod: '2026-12-04' },
    ...BLOG_ARTICLES.map((post) => ({
      loc: `${origin}/blog/${post.slug}`,
      lastmod: BLOG_LASTMOD_BY_SLUG[post.slug] || '2026-11-20',
    })),
  ];

  const urlNodes = entries
    .map(
      (u) =>
        `  <url>\n    <loc>${xmlEscape(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n  </url>`
    )
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlNodes,
    '</urlset>',
    '',
  ].join('\n');
}

export function buildLlmsTxt(origin: string): string {
  const sections = new Map<string, typeof DOC_PAGES>();
  for (const doc of DOC_PAGES) {
    const group = sections.get(doc.section) ?? [];
    group.push(doc);
    sections.set(doc.section, group);
  }

  const lines: string[] = [
    '# DeployOS',
    '',
    `> DeployOS is a simple, self-hosted, AI-native deployment and monitoring platform created by ${AUTHOR.name} (${AUTHOR.url}). It unifies a 16-view Web Control Plane, a 3.86 MiB native Windows Desktop app (Tauri v2 + Rust), and a 16-tool Zod-validated MCP server with two-step SHA-256 human confirmation on a single Linux VPS with zero open inbound ports.`,
    '',
    'DeployOS runs an 11-service hardened Docker architecture (socketless Traefik v3.6, Cloudflare Tunnel ingress, Prometheus, Loki, CrowdSec WAF, PostgreSQL 16, and Redis 7) inside a ~1.6 vCPU / ~1.5 GB RAM baseline budget so solo builders, indie SaaS founders, and small engineering teams can ship zero-downtime blue-green releases on a $10-$20/month VPS.',
    '',
    '## Key Platform Facts',
    '',
    ...PROOF_METRICS.map((m) => `- **${m.value}${m.suffix} ${m.label}**: ${m.detail}`),
    `- **Canonical Website**: ${origin}/`,
    `- **Creator**: [${AUTHOR.name}](${AUTHOR.url}) (${AUTHOR.role})`,
    '',
  ];

  for (const [sectionName, docs] of sections.entries()) {
    lines.push(`## Documentation: ${sectionName}`, '');
    for (const doc of docs) {
      lines.push(`- [${doc.title}](${origin}/docs/${doc.slug}): ${doc.description}`);
    }
    lines.push('');
  }

  lines.push('## Engineering Blog', '');
  lines.push(
    `- [DeployOS Engineering Blog Index](${origin}/blog): Deep dives into MCP safety protocols, zero-open-port VPS networking, Tauri v2 desktop architecture, and observability budgeting.`
  );
  for (const post of BLOG_ARTICLES) {
    lines.push(`- [${post.title}](${origin}/blog/${post.slug}): ${post.excerpt}`);
  }
  lines.push('');

  lines.push('## Optional', '');
  lines.push(
    `- [Complete Technical Corpus (llms-full.txt)](${origin}/llms-full.txt): Full compiled Markdown reference containing all 16 DeployOS documentation guides, all 16 MCP tool schemas, 11 Docker service resource budgets, and all 4 engineering articles.`,
    `- [XML Sitemap](${origin}/sitemap.xml): Canonical URL index for search and AI crawlers.`,
    `- [Yassine CHOURAICHI Portfolio](${AUTHOR.url}): Creator engineering portfolio and architecture case studies.`,
    ''
  );

  return lines.join('\n');
}

function renderDocBlockMarkdown(block: DocBlock): string {
  switch (block.type) {
    case 'heading': {
      const hashes = block.level === 3 ? '####' : '###';
      return `${hashes} ${block.text ?? ''}\n`;
    }
    case 'paragraph':
      return `${block.text ?? ''}\n`;
    case 'list':
      return (block.items ?? []).map((item) => `- ${item}`).join('\n') + '\n';
    case 'callout':
      return `> **${block.title ?? 'Note'}**: ${block.text ?? ''}\n`;
    case 'code': {
      const lang = block.language ?? '';
      const header = block.filename ? `File: \`${block.filename}\`\n` : '';
      return `${header}\`\`\`${lang}\n${block.code ?? ''}\n\`\`\`\n`;
    }
    case 'mcp-table': {
      const rows = MCP_TOOLS.map(
        (t) =>
          `| \`${t.name}\` | ${t.group} | \`${t.scope}\` | ${t.risk} | ${t.confirmation} | ${t.summary} | \`${t.inputSchema}\` |`
      );
      return [
        '| Tool | Group | Scope | Risk | Confirmation | Summary | Input Schema |',
        '| --- | --- | --- | --- | --- | --- | --- |',
        ...rows,
        '',
      ].join('\n');
    }
    case 'docker-table': {
      const rows = DOCKER_SERVICES.map(
        (s) =>
          `| \`${s.name}\` | ${s.runtime} | ${s.category} | ${s.cpuLimit} | ${s.ramLimit} | ${s.purpose} | ${s.hardening} |`
      );
      return [
        '| Service | Runtime | Category | CPU Limit | RAM Limit | Purpose | Hardening |',
        '| --- | --- | --- | --- | --- | --- | --- |',
        ...rows,
        '',
      ].join('\n');
    }
    case 'postgres-tables':
      return 'Refer to the 20-table PostgreSQL relational schema and JSONB collections documented in this guide.\n';
    default:
      return '';
  }
}

export function buildLlmsFullTxt(origin: string): string {
  const lines: string[] = [
    '# DeployOS - Complete Technical Documentation & Engineering Corpus',
    '',
    `> Canonical Domain: ${origin}`,
    `> Summary Index: ${origin}/llms.txt`,
    `> Creator: ${AUTHOR.name} (${AUTHOR.role}) - ${AUTHOR.url}`,
    '',
    '## Platform Overview',
    '',
    'DeployOS is a self-hosted, AI-native deployment and monitoring platform designed for single-VPS and multi-server production workloads. It combines three synchronized control interfaces (Web Control Plane, native Windows Desktop app built with Tauri v2 & Rust, and a 16-tool Model Context Protocol server) with a hardened 11-service Docker runtime.',
    '',
    '### Verified Baseline Metrics',
    ...PROOF_METRICS.map((m) => `- ${m.value}${m.suffix} ${m.label}: ${m.detail}`),
    '',
    '### Zero-Downtime Deployment Pipeline Stages',
    ...PIPELINE_STAGES.map(
      (p) => `- **${p.label}** (${p.duration}): ${p.detail} Safety: ${p.safetyNote}`
    ),
    '',
    '### Defense-in-Depth Security Layers',
    ...SECURITY_LAYERS.map(
      (s) => `- **Layer ${s.step} - ${s.title}** (${s.mechanism}): ${s.detail}`
    ),
    '',
    '---',
    '',
    '# Part 1: Technical Documentation Portal (16 Guides)',
    '',
  ];

  for (const doc of DOC_PAGES) {
    lines.push(
      `## [${doc.section}] ${doc.title}`,
      `URL: ${origin}/docs/${doc.slug}`,
      `Summary: ${doc.description}`,
      ''
    );
    for (const block of doc.blocks) {
      const rendered = renderDocBlockMarkdown(block);
      if (rendered) {
        lines.push(rendered);
      }
    }
    lines.push('---', '');
  }

  lines.push('# Part 2: Engineering Blog Articles', '');

  for (const post of BLOG_ARTICLES) {
    lines.push(
      `## ${post.title}`,
      `URL: ${origin}/blog/${post.slug}`,
      `Category: ${post.category} | Published: ${post.date} | Reading Time: ${post.readTime}`,
      `Author: ${post.author.name} (${post.author.role})`,
      '',
      `> ${post.excerpt}`,
      ''
    );
    for (const sec of post.sections) {
      lines.push(`### ${sec.heading}`, '');
      for (const para of sec.paragraphs) {
        lines.push(para, '');
      }
      if (sec.code) {
        lines.push(
          `File: \`${sec.code.filename}\``,
          `\`\`\`${sec.code.language}`,
          sec.code.content,
          '```',
          ''
        );
      }
      if (sec.callout) {
        lines.push(`> **${sec.callout.title}**: ${sec.callout.body}`, '');
      }
    }
    lines.push('---', '');
  }

  return lines.join('\n');
}

// =============================================================================
// Deterministic 1200x630 Branded PNG Generator (Zero Native Dependencies)
// =============================================================================
const FONT_5X7: Record<string, number[]> = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01111, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b01111],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01111, 0b10000, 0b10000, 0b10011, 0b10001, 0b10001, 0b01111],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b11111],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b10010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b10001],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
  '0': [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
  '1': [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  '2': [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
  '3': [0b11110, 0b00001, 0b00001, 0b01110, 0b00001, 0b00001, 0b11110],
  '6': [0b01110, 0b10000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
  '.': [0b00000, 0b00000, 0b00000, 0b00000, 0b00000, 0b00110, 0b00110],
  '|': [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  '-': [0b00000, 0b00000, 0b00000, 0b11111, 0b00000, 0b00000, 0b00000],
  ' ': [0, 0, 0, 0, 0, 0, 0],
};

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function buildOgImagePng(): Buffer {
  const width = 1200;
  const height = 630;
  const rgb = new Uint8Array(width * height * 3);

  const setPx = (x: number, y: number, r: number, g: number, b: number, alpha = 1) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = (y * width + x) * 3;
    if (alpha >= 1) {
      rgb[idx] = r;
      rgb[idx + 1] = g;
      rgb[idx + 2] = b;
    } else {
      rgb[idx] = Math.round(rgb[idx] * (1 - alpha) + r * alpha);
      rgb[idx + 1] = Math.round(rgb[idx + 1] * (1 - alpha) + g * alpha);
      rgb[idx + 2] = Math.round(rgb[idx + 2] * (1 - alpha) + b * alpha);
    }
  };

  // 1. Deep architectural slate base (#090D16) + subtle radial electric blue glow + grid
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (x - 320) / 620;
      const dy = (y - 260) / 420;
      const glow = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
      const r = Math.min(255, Math.round(9 + glow * 16));
      const g = Math.min(255, Math.round(13 + glow * 42));
      const b = Math.min(255, Math.round(22 + glow * 105));
      const isGrid = x % 48 === 0 || y % 48 === 0;
      const idx = (y * width + x) * 3;
      rgb[idx] = isGrid ? Math.min(255, r + 9) : r;
      rgb[idx + 1] = isGrid ? Math.min(255, g + 13) : g;
      rgb[idx + 2] = isGrid ? Math.min(255, b + 22) : b;
    }
  }

  const fillRect = (x0: number, y0: number, w: number, h: number, r: number, g: number, b: number, a = 1) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        setPx(x, y, r, g, b, a);
      }
    }
  };

  // 2. Framed surface card (x: 72..1128, y: 66..564)
  fillRect(72, 66, 1056, 498, 13, 20, 34, 0.88);
  // Top accent gradient bar (#2563EB -> #38BDF8)
  for (let x = 72; x < 1128; x++) {
    const t = (x - 72) / 1056;
    const r = Math.round(37 * (1 - t) + 56 * t);
    const g = Math.round(99 * (1 - t) + 189 * t);
    const b = Math.round(235 * (1 - t) + 248 * t);
    fillRect(x, 66, 1, 5, r, g, b, 1);
  }
  // Subtle border lines
  fillRect(72, 563, 1056, 1, 38, 56, 88, 1);
  fillRect(72, 66, 1, 498, 38, 56, 88, 1);
  fillRect(1127, 66, 1, 498, 38, 56, 88, 1);

  // 3. Layered DeployOS geometric emblem
  fillRect(156, 146, 74, 74, 14, 165, 233, 0.28);
  fillRect(144, 138, 74, 74, 14, 165, 233, 0.58);
  fillRect(132, 130, 74, 74, 37, 99, 235, 1);
  fillRect(152, 150, 34, 34, 13, 20, 34, 1);
  fillRect(152, 163, 22, 8, 56, 189, 248, 1);

  const drawText = (text: string, startX: number, startY: number, scale: number, r: number, g: number, b: number) => {
    let cursorX = startX;
    const upper = text.toUpperCase();
    for (const ch of upper) {
      const glyph = FONT_5X7[ch] ?? FONT_5X7[' '];
      for (let row = 0; row < 7; row++) {
        const bits = glyph[row];
        for (let col = 0; col < 5; col++) {
          if ((bits >> (4 - col)) & 1) {
            fillRect(cursorX + col * scale, startY + row * scale, scale, scale, r, g, b, 1);
          }
        }
      }
      cursorX += 6 * scale;
    }
  };

  // 4. Crisp brand typography
  drawText('DEPLOYOS', 248, 142, 8, 248, 250, 252);
  drawText('SELF HOSTED AI NATIVE DEPLOYMENT', 132, 262, 5, 226, 232, 240);
  drawText('WEB  |  WINDOWS DESKTOP  |  16 TOOL MCP SERVER', 132, 326, 3, 56, 189, 248);
  drawText('ZERO OPEN INBOUND PORTS  -  SINGLE VPS CONTROL PLANE', 132, 368, 3, 148, 163, 184);

  // Bottom attribution pill
  fillRect(132, 456, 936, 54, 18, 28, 48, 1);
  fillRect(132, 456, 4, 54, 37, 99, 235, 1);
  drawText('DEPLOYOS.YASSINECHOURAICHI.COM  |  BY YASSINE CHOURAICHI', 158, 473, 3, 241, 245, 249);

  // Encode PNG scanlines (filter byte 0 per row)
  const rawData = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 3);
    rawData[rowStart] = 0;
    Buffer.from(rgb.buffer, y * width * 3, width * 3).copy(rawData, rowStart + 1);
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // truecolor RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(rawData, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function generateAllSeoFiles(rootDir = process.cwd()): {
  origin: string;
  files: string[];
} {
  const origin = resolveSiteOrigin();
  const publicDir = path.resolve(rootDir, 'public');
  fs.mkdirSync(publicDir, { recursive: true });

  const robotsPath = path.join(publicDir, 'robots.txt');
  const sitemapPath = path.join(publicDir, 'sitemap.xml');
  const llmsPath = path.join(publicDir, 'llms.txt');
  const llmsFullPath = path.join(publicDir, 'llms-full.txt');
  const ogImagePath = path.join(publicDir, 'og-image.png');

  fs.writeFileSync(robotsPath, buildRobotsTxt(origin), 'utf8');
  fs.writeFileSync(sitemapPath, buildSitemapXml(origin), 'utf8');
  fs.writeFileSync(llmsPath, buildLlmsTxt(origin), 'utf8');
  fs.writeFileSync(llmsFullPath, buildLlmsFullTxt(origin), 'utf8');
  fs.writeFileSync(ogImagePath, buildOgImagePng());

  return {
    origin,
    files: [robotsPath, sitemapPath, llmsPath, llmsFullPath, ogImagePath],
  };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() ===
    path.resolve(process.cwd(), 'scripts', 'generate-seo-files.ts').toLowerCase();

if (isDirectRun) {
  const result = generateAllSeoFiles();
  console.log(
    `[seo] Generated ${result.files.length} discovery & social assets for ${result.origin}`
  );
}
