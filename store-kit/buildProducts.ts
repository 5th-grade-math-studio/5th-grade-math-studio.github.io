import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GRADE_LIST, type GradeCurriculum } from '../src/data/curriculum.ts';
import { MATH_GLOSSARY_ENTRIES, type MathGlossaryEntry } from '../src/data/mathGlossary.ts';
import {
  generateReviewPacket,
  type ReviewPacketGrade,
  type ReviewPacketSpec,
  type ReviewUnitId,
} from '../src/math/reviewPacket.ts';
import { generateQrMatrix } from '../src/utils/qrCode.ts';
import { STRATEGY_ANCHOR_CHARTS, type StrategyAnchorChart } from './templates/anchorDiagrams.ts';
import { COVER_BASE_CSS, PDF_BASE_CSS } from './templates/pdfStyles.ts';
import { renderSpiralWorkspaceHtml, type SpiralWorkspaceGrade } from './templates/spiralWorkspaces.ts';

const SITE_ORIGIN = 'https://elementarymath.org';
const BRAND_NAME = 'Elementary Math Studio';
const BRAND_FOOTER = 'Elementary Math Studio · elementarymath.org · Single-Classroom License';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.join(__dirname, 'out');
const COVERS_DIR = path.join(OUT_DIR, 'covers');
const LISTINGS_DIR = path.join(OUT_DIR, 'listings');
const G3_TO_G5_GRADE_LIST = GRADE_LIST.filter((g) => g.grade >= 3);
const G3_TO_G5_GLOSSARY_ENTRIES = MATH_GLOSSARY_ENTRIES.filter((entry) =>
  entry.unitRefs.some((ref) => ref.grade >= 3)
);

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function toFullUrl(routePath: string): string {
  if (!routePath || routePath === '/') return `${SITE_ORIGIN}/`;
  const normalized = routePath.startsWith('/') ? routePath : `/${routePath}`;
  return `${SITE_ORIGIN}/#${normalized}`;
}

function renderQrSvg(url: string, sizePx: number): string {
  const qr = generateQrMatrix(url, { ecc: 'M', quietZone: 4 });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${qr.svgViewBoxSize} ${qr.svgViewBoxSize}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges"><rect width="${qr.svgViewBoxSize}" height="${qr.svgViewBoxSize}" fill="#FFFFFF"/><path d="${qr.pathData}" fill="#0F172A"/></svg>`;
}

function renderWatermark(): string {
  return `<div class="watermark-layer" aria-hidden="true">
    <div class="watermark-stamp">PREVIEW · ELEMENTARYMATH.ORG</div>
    <div class="watermark-stamp">PREVIEW · ELEMENTARYMATH.ORG</div>
    <div class="watermark-stamp">PREVIEW · ELEMENTARYMATH.ORG</div>
  </div>`;
}

function renderPage(
  contentHtml: string,
  pageNumber: number,
  totalPages: number,
  options?: { watermark?: boolean; white?: boolean; footerLeft?: string }
): string {
  const pageCls = options?.white ? 'page page-white' : 'page';
  const left = escapeHtml(options?.footerLeft ?? BRAND_FOOTER);
  return `<section class="${pageCls}">
    ${options?.watermark ? renderWatermark() : ''}
    ${contentHtml}
    <footer class="page-footer">
      <span>${left}</span>
      <span>Page ${pageNumber} of ${totalPages}</span>
    </footer>
  </section>`;
}

function wrapPdfDocument(title: string, pagesHtml: string[]): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>${PDF_BASE_CSS}</style>
</head>
<body>
${pagesHtml.join('\n')}
</body>
</html>`;
}

function renderRoleAccentClass(roleClass: MathGlossaryEntry['roleClass']): string {
  switch (roleClass) {
    case 'role-amber':
      return 'accent-amber';
    case 'role-emerald':
      return 'accent-emerald';
    case 'role-rose':
      return 'accent-rose';
    case 'role-indigo':
      return 'accent-indigo';
    default:
      return 'accent-slate';
  }
}

function renderGradePill(grade: 3 | 4 | 5): string {
  const cls = grade === 3 ? 'pill-g3' : grade === 4 ? 'pill-g4' : 'pill-g5';
  return `<span class="pill ${cls}">G${grade}</span>`;
}

function renderFiveRolesPosterInner(): string {
  const roles = [
    {
      cls: 'role-slate',
      badge: '1 · SLATE / PIZARRA',
      titleEn: 'Dividend · Whole · Base Value',
      titleEs: 'Dividendo · Entero · Valor base',
      descEn: 'The starting total you are splitting, comparing, or building upon.',
      descEs: 'El total inicial que estás dividiendo, comparando o usando de base.',
      example: '768 in 768 ÷ 24  ·  4 in 4.67',
    },
    {
      cls: 'role-amber',
      badge: '2 · AMBER / ÁMBAR',
      titleEn: 'Divisor · Tenths · Key Parameter',
      titleEs: 'Divisor · Décimos · Parámetro clave',
      descEn: 'The group size, number of shares, tenths place, or key factor.',
      descEs: 'El tamaño de grupo, cantidad de partes, décimos o factor clave.',
      example: '24 in 768 ÷ 24  ·  0.6 in 4.67',
    },
    {
      cls: 'role-emerald',
      badge: '3 · EMERALD / ESMERALDA',
      titleEn: 'Quotient · Hundredths · Verified Answer',
      titleEs: 'Cociente · Centésimos · Respuesta verificada',
      descEn: 'The final result you earn, build, or confirm with a check.',
      descEs: 'El resultado final que obtienes, construyes o confirmas.',
      example: '32 in 768 ÷ 24 = 32  ·  0.07 in 4.67',
    },
    {
      cls: 'role-rose',
      badge: '4 · ROSE / ROSA',
      titleEn: 'Product · Thousandths · Subtracted Amount',
      titleEs: 'Producto · Milésimos · Cantidad restada',
      descEn: 'Multiplied chunks taken away during division or partial products.',
      descEs: 'Partes multiplicadas que se restan en división o productos parciales.',
      example: '− 72 in Box Division  ·  6 × 30 = 180',
    },
    {
      cls: 'role-indigo',
      badge: '5 · INDIGO / ÍNDIGO',
      titleEn: 'Remainder · Carry · Midpoint · Annexed 0s',
      titleEs: 'Residuo · Llevada · Punto medio · Ceros agregados',
      descEn: 'What carries over, remains as r/d, or holds a place value open.',
      descEs: 'Lo que se lleva, queda como r/d o mantiene un lugar posicional.',
      example: '1/4 in 36 1/4  ·  carry 2  ·  680',
    },
  ];

  return `<header class="page-header">
    <div class="page-header-left">
      <span class="eyebrow">Classroom Anchor Poster · Bilingual EN / ES</span>
      <h1 class="page-title">The 5 Color-Coded Math Roles</h1>
      <p class="page-subtitle">Same colors across every Grade 3, 4, and 5 studio so students spot meaning at a glance.</p>
    </div>
    <div class="badge-row">
      <span class="pill pill-g3">Grade 3</span>
      <span class="pill pill-g4">Grade 4</span>
      <span class="pill pill-g5">Grade 5</span>
    </div>
  </header>
  <div class="page-body">
    ${roles
      .map(
        (r) => `<div class="card ${r.cls}" style="padding: 13px 16px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:4px;">
            <span style="font-size:8pt;font-weight:900;letter-spacing:0.06em;">${escapeHtml(r.badge)}</span>
            <span style="background:rgba(255,255,255,0.8);border:1px solid rgba(15,23,42,0.12);border-radius:999px;padding:2px 9px;font-size:7.6pt;font-weight:800;">${escapeHtml(r.example)}</span>
          </div>
          <div style="font-size:12.2pt;font-weight:900;line-height:1.2;">${escapeHtml(r.titleEn)}</div>
          <div style="font-size:10.4pt;font-weight:800;opacity:0.9;margin-bottom:4px;">${escapeHtml(r.titleEs)}</div>
          <div style="font-size:8.6pt;line-height:1.3;"><strong>EN:</strong> ${escapeHtml(r.descEn)}<br/><strong>ES:</strong> ${escapeHtml(r.descEs)}</div>
        </div>`
      )
      .join('\n')}
    <div class="sand-card" style="display:flex;align-items:center;justify-content:space-between;gap:14px;">
      <div>
        <div class="section-label" style="color:#0f766e;">Classroom Tip · Consejo para el aula</div>
        <div style="font-size:8.4pt;color:#1e293b;">
          Project this color legend next to your whiteboard or tuck it inside student math folders. Every interactive visual on <strong>elementarymath.org</strong> matches these exact 5 colors — 100% free with zero student logins!
        </div>
      </div>
      <div class="qr-chip">
        ${renderQrSvg(toFullUrl('/'), 66)}
        <div class="qr-chip-meta">
          <span class="qr-chip-title">Try Free Live</span>
          <span class="qr-chip-url">elementarymath.org</span>
          <span>No account needed</span>
        </div>
      </div>
    </div>
  </div>`;
}

function renderAnchorChartInner(chart: StrategyAnchorChart): string {
  const fullUrl = toFullUrl(chart.studioPath);
  return `<header class="page-header">
    <div class="page-header-left">
      <span class="eyebrow">Strategy Anchor Chart ${chart.chartNumber} of ${STRATEGY_ANCHOR_CHARTS.length} · ${escapeHtml(chart.standard)}</span>
      <h1 class="page-title">${escapeHtml(chart.titleEn)}</h1>
      <p class="page-subtitle">${escapeHtml(chart.titleEs)} — ${escapeHtml(chart.exampleHeading)}</p>
    </div>
    <div class="badge-row">
      <span class="pill ${chart.gradePillClass}">${escapeHtml(chart.gradeLabel)}</span>
      <span class="pill pill-teal-soft">EN / ES</span>
    </div>
  </header>
  <div class="page-body">
    <div class="diagram-box">
      ${chart.svgDiagram}
    </div>
    <div class="two-col">
      <div class="card accent-slate">
        <p class="section-label" style="color:#0f766e;">Step-by-Step (English)</p>
        <ol class="step-list">
          ${chart.stepsEn.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
        </ol>
      </div>
      <div class="card accent-emerald">
        <p class="section-label" style="color:#065f46;">Paso a paso (Español)</p>
        <ol class="step-list">
          ${chart.stepsEs.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
        </ol>
      </div>
    </div>
    <div class="two-col">
      <div class="sand-card">
        <p class="section-label" style="color:#92400e;">Ask Your Student</p>
        <ul class="step-list">
          ${chart.familyQuestionsEn.map((q) => `<li>${escapeHtml(q)}</li>`).join('')}
        </ul>
      </div>
      <div class="sand-card">
        <p class="section-label" style="color:#3730a3;">Pregunte a su estudiante</p>
        <ul class="step-list">
          ${chart.familyQuestionsEs.map((q) => `<li>${escapeHtml(q)}</li>`).join('')}
        </ul>
      </div>
    </div>
    <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:14px;background:#ffffff;">
      <div style="display:flex;flex-direction:column;gap:3px;">
        <span class="eyebrow">Interactive Step-Through Demo · Zero Logins</span>
        <strong style="font-size:10.5pt;color:#0f172a;">Scan to open the free ${escapeHtml(chart.studioLabel)}</strong>
        <span style="font-size:8.2pt;color:#475569;">Model this exact strategy live with Sandbox, Step-Through Demo, Guided Practice, and Sprint modes.</span>
        <span style="font-size:7.6pt;font-weight:700;color:#0f766e;">${escapeHtml(fullUrl)}</span>
      </div>
      <div class="qr-chip">
        ${renderQrSvg(fullUrl, 82)}
        <div class="qr-chip-meta">
          <span class="qr-chip-title">Scan Me</span>
          <span>Free · Ad-Free</span>
          <span>Phone / Tablet</span>
        </div>
      </div>
    </div>
  </div>`;
}

function renderGradeRoadmapInner(gradeDef: GradeCurriculum): string {
  const pillCls = gradeDef.grade === 3 ? 'pill-g3' : gradeDef.grade === 4 ? 'pill-g4' : 'pill-g5';
  const hubUrl = toFullUrl(gradeDef.hubPath);
  const studioCount = gradeDef.units.reduce((sum, u) => sum + u.studios.length, 0);

  const qrSize = gradeDef.grade === 5 ? 38 : 44;
  return `<header class="page-header" style="${gradeDef.grade === 5 ? 'padding-bottom:6px;margin-bottom:6px;' : ''}">
    <div class="page-header-left">
      <span class="eyebrow">Interactive Curriculum Roadmap · ${gradeDef.units.length} Units · ${studioCount} Live Studios</span>
      <h1 class="page-title">${escapeHtml(gradeDef.label)} Unit Guide &amp; QR Directory</h1>
      <p class="page-subtitle">Scan any unit QR code to jump straight into its free interactive visual studio — no accounts required.</p>
    </div>
    <div class="qr-chip">
      ${renderQrSvg(hubUrl, 54)}
      <div class="qr-chip-meta">
        <span class="pill ${pillCls}" style="align-self:flex-start;">${escapeHtml(gradeDef.shortLabel)} Hub</span>
        <span class="qr-chip-url">All ${studioCount} Studios</span>
      </div>
    </div>
  </header>
  <div class="page-body" style="${gradeDef.grade === 5 ? 'gap:6px;' : ''}">
    <div class="roadmap-list" style="${gradeDef.grade === 5 ? 'gap:5px;' : ''}">
      ${gradeDef.units
        .map(
          (unit) => `<div class="unit-card" style="${gradeDef.grade === 5 ? 'padding:4px 8px;' : ''}">
            <div class="unit-card-head">
              <span class="unit-card-title" style="${gradeDef.grade === 5 ? 'font-size:8.6pt;' : ''}"><span class="pill ${pillCls}" style="margin-right:6px;">Unit ${unit.unitNumber}</span>${escapeHtml(unit.emoji)} ${escapeHtml(unit.title)}</span>
              <span style="font-size:6.8pt;font-weight:700;color:#64748b;white-space:nowrap;">${escapeHtml(unit.studios.map((s) => s.standardTag).join(' · '))}</span>
            </div>
            <div class="studio-mini-grid${unit.studios.length === 1 ? ' single-studio' : ''}">
              ${unit.studios
                .map(
                  (studio) => `<div class="studio-mini">
                    <div class="studio-mini-text">
                      <span class="studio-mini-name" style="${gradeDef.grade === 5 ? 'font-size:7.6pt;' : ''}">${escapeHtml(studio.title)}</span>
                      <span class="studio-mini-std" style="${gradeDef.grade === 5 ? 'font-size:6.5pt;' : ''}">${escapeHtml(studio.standardsFull)}</span>
                      <span style="font-size:${gradeDef.grade === 5 ? '6.3pt' : '6.8pt'};color:#475569;line-height:1.18;">${escapeHtml(studio.skillsSummary)}</span>
                    </div>
                    <div style="flex-shrink:0;background:#fff;padding:2px;border-radius:4px;border:1px solid #cbd5e1;">
                      ${renderQrSvg(toFullUrl(studio.path), qrSize)}
                    </div>
                  </div>`
                )
                .join('')}
            </div>
          </div>`
        )
        .join('')}
    </div>
  </div>`;
}

function renderGlossaryPageInner(
  entries: readonly MathGlossaryEntry[],
  chunkIndex: number,
  totalChunks: number,
  startNum: number
): string {
  return `<header class="page-header">
    <div class="page-header-left">
      <span class="eyebrow">Bilingual English ↔ Spanish Math Glossary · Part ${chunkIndex + 1} of ${totalChunks}</span>
      <h1 class="page-title">Illustrated Vocabulary Cards (${startNum}–${startNum + entries.length - 1} of ${G3_TO_G5_GLOSSARY_ENTRIES.length})</h1>
      <p class="page-subtitle">Scan any card’s QR code to practice that concept live with sound, Read Aloud (EN/ES), and visual manipulatives.</p>
    </div>
    <span class="pill pill-teal-soft">70 Core Terms</span>
  </header>
  <div class="page-body">
    <div class="glossary-grid">
      ${entries
        .map((entry) => {
          const g35Refs = entry.unitRefs.filter((r) => r.grade >= 3);
          const grades = Array.from(new Set(g35Refs.map((r) => r.grade))).sort((a, b) => a - b);
          const primaryPath = g35Refs[0]?.studioPath ?? '/';
          const primaryUrl = toFullUrl(primaryPath);
          return `<div class="glossary-card ${renderRoleAccentClass(entry.roleClass)}">
            <div>
              <div class="glossary-terms">
                <span class="glossary-en">${escapeHtml(entry.termEn)}</span>
                <span style="color:#94a3b8;font-weight:900;">↔</span>
                <span class="glossary-es">${escapeHtml(entry.termEs)}</span>
                ${grades.map((g) => renderGradePill(g)).join('')}
              </div>
              <p class="glossary-def"><strong>EN:</strong> ${escapeHtml(entry.defEn)}</p>
              <p class="glossary-def"><strong>ES:</strong> ${escapeHtml(entry.defEs)}</p>
              <span class="glossary-ex">Example / Ejemplo: ${escapeHtml(entry.example)}</span>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;gap:2px;flex-shrink:0;">
              <div style="background:#fff;padding:2px;border:1px solid #cbd5e1;border-radius:4px;">
                ${renderQrSvg(primaryUrl, 50)}
              </div>
              <span style="font-size:6.2pt;font-weight:800;color:#0f766e;">Try Studio</span>
            </div>
          </div>`;
        })
        .join('')}
    </div>
  </div>`;
}

function renderSpiralStudentInner(
  packet: ReviewPacketSpec,
  gradePillClass: 'pill-g3' | 'pill-g4' | 'pill-g5',
  labelPrefix: string
): string {
  const wsGrade: SpiralWorkspaceGrade = packet.grade === 3 ? 'g3' : packet.grade === 4 ? 'g4' : 'g5';
  const hubPath = packet.grade === 3 ? '/grade-3' : packet.grade === 4 ? '/grade-4' : '/grade-5';
  const reviewPath = `/review-packet?g=${packet.grade}&u=${packet.units.join(',')}&n=${packet.count}&s=${packet.seed}`;
  return `<header class="page-header">
    <div class="page-header-left">
      <span class="eyebrow">${escapeHtml(labelPrefix)} · ${escapeHtml(packet.subtitle)}</span>
      <h1 class="page-title">${escapeHtml(packet.title)}</h1>
      <p class="page-subtitle">Show your work in each box. Check answers with the Teacher Answer Key on the next page.</p>
    </div>
    <div class="qr-chip">
      ${renderQrSvg(toFullUrl(reviewPath), 54)}
      <div class="qr-chip-meta">
        <span class="pill ${gradePillClass}" style="align-self:flex-start;">Grade ${packet.grade}</span>
        <span class="qr-chip-url">Seed #${packet.seed}</span>
      </div>
    </div>
  </header>
  <div class="page-body">
    <div class="student-meta">
      <div>Name / Nombre:<div class="student-meta-line"></div></div>
      <div>Date / Fecha:<div class="student-meta-line"></div></div>
      <div>Score:<div class="student-meta-line" style="text-align:right;font-size:8pt;color:#64748b;">/ ${packet.problems.length}</div></div>
    </div>
    <div class="problem-grid">
      ${packet.problems
        .map(
          (prob, idx) => `<div class="problem-card">
            <div class="problem-head">
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="problem-num">${prob.number}</span>
                <span style="font-size:7.2pt;font-weight:800;color:#475569;">${escapeHtml(prob.unitLabel)}</span>
              </div>
              <span class="pill pill-slate-soft">${escapeHtml(prob.standard)}</span>
            </div>
            <p class="problem-prompt">${escapeHtml(prob.prompt)}</p>
            ${
              prob.choices && prob.choices.length > 0
                ? `<div class="problem-choices">${prob.choices
                    .map((c) => `<span class="choice-pill">${escapeHtml(c)}</span>`)
                    .join('')}</div>`
                : ''
            }
            ${renderSpiralWorkspaceHtml(wsGrade, idx, prob.prompt)}
            <div class="answer-line"><span>Answer:</span><div class="answer-blank"></div></div>
          </div>`
        )
        .join('')}
    </div>
    <div class="sand-card" style="padding:6px 10px;display:flex;align-items:center;justify-content:space-between;font-size:7.4pt;">
      <span><strong>Need a visual hint?</strong> Scan the Grade ${packet.grade} QR code or visit <strong>elementarymath.org/#${escapeHtml(hubPath)}</strong> — free &amp; zero logins!</span>
      <span style="color:#0f766e;font-weight:800;">Answer Key on next page →</span>
    </div>
  </div>`;
}

function renderSpiralKeyInner(
  packet: ReviewPacketSpec,
  gradePillClass: 'pill-g3' | 'pill-g4' | 'pill-g5'
): string {
  return `<header class="page-header">
    <div class="page-header-left">
      <span class="eyebrow">Teacher Answer Key &amp; Strategy Hints · Seed #${packet.seed}</span>
      <h1 class="page-title">Grade ${packet.grade} Spiral Review — Answer Key</h1>
      <p class="page-subtitle">Includes CCSS alignment, verified expected answers, and concise coaching hints for small groups.</p>
    </div>
    <span class="pill ${gradePillClass}">Grade ${packet.grade} Key</span>
  </header>
  <div class="page-body">
    <table class="key-table">
      <thead>
        <tr>
          <th style="width:36px;">#</th>
          <th style="width:110px;">Unit / CCSS</th>
          <th style="width:140px;">Expected Answer</th>
          <th>Coaching Hint &amp; Prompt Reference</th>
        </tr>
      </thead>
      <tbody>
        ${packet.problems
          .map(
            (prob) => `<tr>
              <td style="font-weight:900;color:#0f766e;font-size:9.5pt;">${prob.number}</td>
              <td><strong>${escapeHtml(prob.unitLabel)}</strong><br/><span style="font-size:7.2pt;color:#64748b;">${escapeHtml(prob.standard)}</span></td>
              <td><span class="pill role-emerald" style="font-size:8.2pt;padding:3px 9px;">${escapeHtml(prob.expectedDisplay)}</span></td>
              <td>
                <div style="font-size:7.6pt;color:#475569;margin-bottom:3px;"><em>${escapeHtml(prob.prompt)}</em></div>
                <div style="font-size:8pt;color:#0f172a;"><strong>Hint:</strong> ${escapeHtml(prob.hint)}</div>
              </td>
            </tr>`
          )
          .join('')}
      </tbody>
    </table>
    <div class="sand-card" style="display:flex;align-items:center;justify-content:space-between;gap:14px;">
      <div>
        <p class="section-label" style="color:#0f766e;">Need Fresh Versions? · Retake &amp; Differentiation</p>
        <div style="font-size:8.2pt;color:#334155;">
          Open the free <strong>Spiral Review Packet Builder</strong> at <strong>elementarymath.org/#/review-packet</strong> to swap units, switch between 4, 6, or 8 problems, and print unlimited brand-new versions in one click — no accounts, no student data stored.
        </div>
      </div>
      <div class="qr-chip">
        ${renderQrSvg(toFullUrl('/review-packet'), 64)}
        <div class="qr-chip-meta">
          <span class="qr-chip-title">Packet Builder</span>
          <span class="qr-chip-url">Unlimited Free</span>
        </div>
      </div>
    </div>
  </div>`;
}

function renderFamilyLetterInner(): string {
  return `<header class="page-header">
    <div class="page-header-left">
      <span class="eyebrow">Photocopy-Ready Take-Home Handout · English &amp; Español</span>
      <h1 class="page-title">Family Math Companion Letter · Carta a las Familias</h1>
      <p class="page-subtitle">Send home inside Thursday folders or homework binders — families scan once with any phone camera.</p>
    </div>
    <div class="qr-chip">
      ${renderQrSvg(toFullUrl('/'), 60)}
      <div class="qr-chip-meta">
        <span class="qr-chip-title">Free Home Math</span>
        <span class="qr-chip-url">elementarymath.org</span>
      </div>
    </div>
  </header>
  <div class="page-body">
    <div class="letter-box">
      <h3><span>Dear Families,</span><span class="pill pill-teal-soft">English</span></h3>
      <p>This year our class is using <strong>Elementary Math Studio</strong> (<strong>elementarymath.org</strong>) — a completely <strong>free, ad-free, and private</strong> interactive math notebook designed specifically for Grades 3–5. We are excited to share our visual strategy charts and bilingual vocabulary cards with you!</p>
      <ul>
        <li><strong>No logins, passwords, or downloads:</strong> Open it directly on any phone, tablet, Chromebook, or computer.</li>
        <li><strong>Zero data collected:</strong> No student accounts, no names saved, no cookies, and no ads — ever.</li>
        <li><strong>Step-by-Step Visual Demos:</strong> If your child gets stuck on homework, scan the QR code on our anchor chart to replay the exact same visual strategy we use in class (plus optional <em>Read Aloud</em> in English or Spanish).</li>
      </ul>
      <p style="margin-bottom:4px;"><strong>Try tonight:</strong> Ask your child to show you one problem using our 5 color-coded math roles!</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:8px;font-size:8pt;color:#475569;">
        <div>Teacher: ___________________________</div>
        <div>Class / Room: ______________________</div>
      </div>
    </div>

    <div class="letter-box" style="border-left:5px solid #0f766e;">
      <h3><span>Estimadas familias,</span><span class="pill pill-g5">Español</span></h3>
      <p>Este año nuestra clase utiliza <strong>Elementary Math Studio</strong> (<strong>elementarymath.org</strong>), un cuaderno interactivo de matemáticas completamente <strong>gratuito, sin anuncios y privado</strong>, diseñado para los grados 3.º a 5.º. ¡Nos alegra compartir con ustedes nuestras láminas de estrategias y tarjetas de vocabulario bilingües!</p>
      <ul>
        <li><strong>Sin cuentas, contraseñas ni descargas:</strong> Ábralo directamente desde cualquier teléfono, tableta o computadora.</li>
        <li><strong>Cero recopilación de datos:</strong> No pide nombres ni correos, no guarda cookies y nunca muestra anuncios.</li>
        <li><strong>Demostraciones paso a paso:</strong> Si su hijo o hija necesita ayuda con la tarea, escanee el código QR de nuestra lámina para ver exactamente la misma estrategia visual de la clase (con opción de <em>Lectura en voz alta</em> en inglés o español).</li>
      </ul>
      <p style="margin-bottom:4px;"><strong>Pruebe esta noche:</strong> Pida a su estudiante que le explique un problema usando los 5 colores de matemáticas.</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:8px;font-size:8pt;color:#475569;">
        <div>Maestro(a): ________________________</div>
        <div>Clase / Salón: _____________________</div>
      </div>
    </div>

    <div class="sand-card" style="display:flex;align-items:center;justify-content:space-around;gap:10px;padding:9px 12px;">
      <div style="text-align:center;">${renderQrSvg(toFullUrl('/grade-3'), 64)}<div style="font-size:7.6pt;font-weight:900;color:#b45309;margin-top:2px;">Grade 3 / Grado 3</div></div>
      <div style="text-align:center;">${renderQrSvg(toFullUrl('/grade-4'), 64)}<div style="font-size:7.6pt;font-weight:900;color:#4f46e5;margin-top:2px;">Grade 4 / Grado 4</div></div>
      <div style="text-align:center;">${renderQrSvg(toFullUrl('/grade-5'), 64)}<div style="font-size:7.6pt;font-weight:900;color:#0f766e;margin-top:2px;">Grade 5 / Grado 5</div></div>
      <div style="text-align:center;">${renderQrSvg(toFullUrl('/warm-up'), 64)}<div style="font-size:7.6pt;font-weight:900;color:#0f172a;margin-top:2px;">5-Min Warm-Ups</div></div>
    </div>
  </div>`;
}

function renderCoverPageInner(isFreeSampler: boolean): string {
  const pillText = isFreeSampler ? 'FREE 4-PAGE SAMPLER' : 'COMPLETE 28-PAGE BUNDLE';
  const pillBg = isFreeSampler ? '#be123c' : '#0f766e';
  const titleText = isFreeSampler
    ? 'Grades 3–5 Bilingual Math Sampler & QR Guide'
    : 'Grades 3–5 Bilingual Math Family Guide, Anchor Charts & QR Companion';
  const subtitleText = isFreeSampler
    ? 'Preview the 5 color-coded math roles, Box Division with fractional remainders, and a sample Grade 5 Spiral Review — linked to 27 free zero-data interactive studios.'
    : 'Everything you need to connect classroom visuals, English ↔ Spanish vocabulary, and homework support — linked via QR codes to 27 free, zero-data interactive studios.';

  return `<div class="cover-hero">
    <div>
      <div class="cover-banner">
        <span class="brand-mark">Elementary Math Studio</span>
        <span style="background:${pillBg};color:#fff;padding:6px 14px;border-radius:999px;font-size:8.5pt;font-weight:900;letter-spacing:0.06em;">${pillText}</span>
      </div>
      <h1 class="cover-title">${escapeHtml(titleText)}</h1>
      <p class="cover-sub">${escapeHtml(subtitleText)}</p>
      <div class="badge-row" style="margin-top:12px;">
        <span class="pill pill-g3" style="font-size:8.5pt;padding:4px 12px;">Grade 3</span>
        <span class="pill pill-g4" style="font-size:8.5pt;padding:4px 12px;">Grade 4</span>
        <span class="pill pill-g5" style="font-size:8.5pt;padding:4px 12px;">Grade 5</span>
        <span class="pill pill-teal-soft" style="font-size:8.5pt;padding:4px 12px;">English + Español</span>
        <span class="pill pill-slate-soft" style="font-size:8.5pt;padding:4px 12px;">CCSS Aligned · 21 Units</span>
      </div>
      <div class="cover-feature-grid">
        <div class="cover-feature-card"><strong>5 Color-Coded Math Roles Poster</strong><span>Consistent Slate, Amber, Emerald, Rose, and Indigo roles in English &amp; Spanish.</span></div>
        <div class="cover-feature-card"><strong>${isFreeSampler ? 'Sample Box Division Chart' : '5 Strategy Anchor Charts'}</strong><span>${isFreeSampler ? 'Step-by-step vector Box Division chart with carries &amp; fractional remainders (q r/d).' : 'High-resolution vector diagrams with step-by-step carries, splits &amp; fraction bars.'}</span></div>
        <div class="cover-feature-card"><strong>${isFreeSampler ? 'Preview Interactive QR Links' : '70-Term Bilingual Glossary'}</strong><span>${isFreeSampler ? 'Direct QR codes launching 27 free, zero-login visual math studios on elementarymath.org.' : 'Every English/Spanish definition paired with a concrete example &amp; studio QR code.'}</span></div>
        <div class="cover-feature-card"><strong>${isFreeSampler ? '4-Problem Spiral Mini-Check' : '3 Spiral Review Packets + Keys'}</strong><span>${isFreeSampler ? 'Photocopy-ready Grade 5 warmup with visual work boxes &amp; a compact answer key.' : 'Photocopy-ready student worksheets, graph work boxes, coaching hints &amp; family letter.'}</span></div>
      </div>
    </div>

    <div class="diagram-box" style="padding:12px 14px;gap:8px;">
      <div style="font-size:8pt;font-weight:900;color:#0f766e;text-transform:uppercase;letter-spacing:0.08em;">Preview · Clean Classroom Notebook Visual Style</div>
      ${STRATEGY_ANCHOR_CHARTS[2].svgDiagram}
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;background:#0f172a;color:#ffffff;border-radius:14px;padding:12px 16px;">
      <div style="display:flex;flex-direction:column;gap:2px;">
        <span style="font-size:7.6pt;font-weight:800;letter-spacing:0.08em;color:#5eead4;text-transform:uppercase;">Zero-Data Student Guarantee</span>
        <strong style="font-size:12pt;">100% Free Interactive Companion Site</strong>
        <span style="font-size:8.4pt;color:#cbd5e1;">No logins · No ads · No cookies · No tracking · Scan to open elementarymath.org</span>
      </div>
      <div style="background:#ffffff;padding:5px;border-radius:10px;flex-shrink:0;">
        ${renderQrSvg(toFullUrl('/'), 74)}
      </div>
    </div>
  </div>`;
}

function renderTocAndTermsInner(): string {
  return `<header class="page-header">
    <div class="page-header-left">
      <span class="eyebrow">Teacher Quick-Start &amp; Terms of Use</span>
      <h1 class="page-title">Table of Contents &amp; Classroom License</h1>
      <p class="page-subtitle">Prepared by ${BRAND_NAME} · All interactive links open free at elementarymath.org</p>
    </div>
    <span class="pill pill-teal-soft">28 Pages Total</span>
  </header>
  <div class="page-body">
    <div class="card">
      <p class="section-label" style="color:#0f766e;">What’s Inside This Bundle</p>
      <table class="toc-table">
        <tr><td><strong>Cover &amp; Quick Overview</strong></td><td class="toc-pg">Page 1</td></tr>
        <tr><td><strong>Table of Contents, Teacher Quick-Start &amp; Terms of Use</strong></td><td class="toc-pg">Page 2</td></tr>
        <tr><td><strong>5 Color-Coded Math Roles Master Poster (English &amp; Español)</strong></td><td class="toc-pg">Page 3</td></tr>
        <tr><td><strong>5 Full-Page Bilingual Strategy Anchor Charts</strong> (Equal Groups, Area Model &amp; Standard Algorithm, Box Division w/ Fractional Remainders, Unlike Fractions, Decimals &amp; Volume)</td><td class="toc-pg">Pages 4–8</td></tr>
        <tr><td><strong>Grades 3, 4 &amp; 5 Unit Roadmaps &amp; 27-Studio Live QR Directories</strong> (All 21 Grades 3–5 CCSS math units)</td><td class="toc-pg">Pages 9–11</td></tr>
        <tr><td><strong>Complete 70-Term Bilingual English ↔ Spanish Math Glossary</strong> (Grade badges, examples &amp; QR links)</td><td class="toc-pg">Pages 12–21</td></tr>
        <tr><td><strong>3 Multi-Unit Spiral Review Packets + Full Teacher Answer Keys</strong> (Grade 3, Grade 4 &amp; Grade 5)</td><td class="toc-pg">Pages 22–27</td></tr>
        <tr><td><strong>Photocopy-Ready Bilingual Family Take-Home Letter</strong> (English &amp; Español)</td><td class="toc-pg">Page 28</td></tr>
      </table>
    </div>
    <div class="two-col">
      <div class="card accent-indigo">
        <p class="section-label" style="color:#3730a3;">3 Fast Ways to Use This Tomorrow</p>
        <ol class="step-list">
          <li><strong>Wall Anchor Charts (Pages 3–8):</strong> Print on color paper or laminate. Scan the bottom-right QR code on a smartboard to launch the exact matching interactive demo during your mini-lesson.</li>
          <li><strong>Student Math Folders (Pages 12–21):</strong> Copy the bilingual glossary cards relevant to your current unit so multilingual learners and families share exact vocabulary.</li>
          <li><strong>Homework &amp; Checkpoints (Pages 22–28):</strong> Send the bilingual family letter home once and print fresh spiral reviews anytime from elementarymath.org/#/review-packet.</li>
        </ol>
      </div>
      <div class="card accent-emerald">
        <p class="section-label" style="color:#065f46;">Zero-Data Student Privacy Note</p>
        <p style="font-size:8.2pt;margin:0 0 6px;line-height:1.38;">
          Every QR code in this PDF links strictly to <strong>https://elementarymath.org/</strong> — a safe, privacy-first classroom web app designed for Grades 3–5.
        </p>
        <ul class="step-list">
          <li>No student accounts, names, emails, or logins.</li>
          <li>No cookies, local storage, ads, or third-party trackers.</li>
          <li>Works seamlessly on Chromebooks, iPads, phones, and smartboards.</li>
        </ul>
      </div>
    </div>
    <div class="sand-card">
      <p class="section-label" style="color:#92400e;">Terms of Use · Single-Classroom License</p>
      <p style="font-size:8pt;color:#334155;margin:0 0 4px;line-height:1.36;">
        © ${new Date().getFullYear()} <strong>${BRAND_NAME} (elementarymath.org)</strong>. Your purchase grants a <strong>single-classroom, non-transferable license</strong> for one teacher to print, photocopy, project, or share digitally inside a password-protected classroom portal (such as Google Classroom or Canvas) for your own students and their families.
      </p>
      <p style="font-size:8pt;color:#334155;margin:0 0 4px;line-height:1.36;">
        Please do <strong>not</strong> redistribute, resell, upload to public file-sharing sites, or share across multiple teachers without purchasing additional licenses. <em>Independent educator-created companion; aligned to Common Core State Standards and not affiliated with, sponsored by, or endorsed by any curriculum publisher, NGA Center, or CCSSO.</em>
      </p>
      <p style="font-size:7.6pt;color:#475569;margin:0;line-height:1.34;">
        <strong>Common Core State Standards:</strong> © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.
      </p>
    </div>
  </div>`;
}

function makeSpiralPackets(): { g3: ReviewPacketSpec; g4: ReviewPacketSpec; g5: ReviewPacketSpec; sampler: ReviewPacketSpec } {
  const g3Units: ReviewUnitId[] = ['unit-1', 'unit-2', 'unit-4', 'unit-5'];
  const g4Units: ReviewUnitId[] = ['unit-1', 'unit-2', 'unit-4', 'unit-6'];
  const g5Units: ReviewUnitId[] = ['unit-1', 'unit-2', 'unit-4', 'unit-6'];
  return {
    g3: generateReviewPacket({ grade: 3, units: g3Units, count: 6, seed: 202603 }),
    g4: generateReviewPacket({ grade: 4, units: g4Units, count: 6, seed: 202604 }),
    g5: generateReviewPacket({ grade: 5, units: g5Units, count: 6, seed: 202605 }),
    sampler: generateReviewPacket({ grade: 5, units: ['unit-1', 'unit-4'], count: 4, seed: 202611 }),
  };
}

function chunkGlossary(entries: readonly MathGlossaryEntry[], perPage: number): MathGlossaryEntry[][] {
  const chunks: MathGlossaryEntry[][] = [];
  for (let i = 0; i < entries.length; i += perPage) {
    chunks.push(entries.slice(i, i + perPage));
  }
  return chunks;
}

export function buildFreeSamplerHtml(): string {
  const { sampler } = makeSpiralPackets();
  const total = 4;
  const pages = [
    renderPage(renderCoverPageInner(true), 1, total),
    renderPage(renderFiveRolesPosterInner(), 2, total),
    renderPage(renderAnchorChartInner(STRATEGY_ANCHOR_CHARTS[2]), 3, total),
    renderPage(
      `<header class="page-header">
        <div class="page-header-left">
          <span class="eyebrow">Free Sampler · Grade 5 Multi-Unit Check</span>
          <h1 class="page-title">Sample Spiral Review &amp; Answer Key</h1>
          <p class="page-subtitle">Try this 4-problem warmup tomorrow — plus get the complete 28-page Grades 3–5 Bundle!</p>
        </div>
        <span class="pill pill-g5">Free Sample</span>
      </header>
      <div class="page-body">
        <div class="problem-grid" style="flex:0 0 auto;">
          ${sampler.problems
            .map(
              (prob, idx) => `<div class="problem-card">
                <div class="problem-head">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span class="problem-num">${prob.number}</span>
                    <span style="font-size:7.2pt;font-weight:800;color:#475569;">${escapeHtml(prob.unitLabel)}</span>
                  </div>
                  <span class="pill pill-slate-soft">${escapeHtml(prob.standard)}</span>
                </div>
                <p class="problem-prompt">${escapeHtml(prob.prompt)}</p>
                ${renderSpiralWorkspaceHtml('sampler', idx, prob.prompt)}
                <div class="answer-line"><span>Answer:</span><div class="answer-blank"></div></div>
              </div>`
            )
            .join('')}
        </div>
        <div class="sand-card" style="padding:8px 12px;">
          <p class="section-label" style="color:#065f46;">Compact Answer Key (Fold Before Copying)</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;font-size:7.6pt;color:#0f172a;">
            ${sampler.problems
              .map(
                (p) => `<div><strong>#${p.number}:</strong> ${escapeHtml(p.expectedDisplay)} <span style="color:#64748b;">(${escapeHtml(p.standard)})</span></div>`
              )
              .join('')}
          </div>
        </div>
        <div class="card" style="background:#0f172a;color:#ffffff;border-color:#0f172a;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 16px;">
          <div>
            <div style="font-size:7.6pt;font-weight:900;color:#5eead4;text-transform:uppercase;letter-spacing:0.08em;">Love This Sampler?</div>
            <strong style="font-size:12pt;display:block;margin:2px 0;">Get the Complete 28-Page Grades 3–5 Bilingual Bundle</strong>
            <span style="font-size:8pt;color:#cbd5e1;">All 5 Bilingual Strategy Anchor Charts · 70-Term EN/ES Glossary · 21-Unit QR Roadmaps · 3 Full Spiral Review Packets &amp; Keys · Bilingual Family Letter.</span>
          </div>
          <div style="background:#14b8a6;color:#0f172a;border-radius:10px;padding:8px 12px;text-align:center;flex-shrink:0;">
            <strong style="font-size:14pt;display:block;line-height:1;">\$19</strong>
            <span style="font-size:6.8pt;font-weight:800;">28-Page Bundle</span>
          </div>
        </div>
        <p style="font-size:6.8pt;color:#64748b;margin:0;text-align:center;line-height:1.35;">
          Free single-classroom sample by ${BRAND_NAME} (elementarymath.org). Share freely with parents and students!<br/>
          Common Core State Standards: © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.
        </p>
      </div>`,
      4,
      total
    ),
  ];
  return wrapPdfDocument('Elementary Math Studio - Free Grades 3-5 Sampler', pages);
}

export function buildFullBundleHtml(): string {
  const { g3, g4, g5 } = makeSpiralPackets();
  const glossaryChunks = chunkGlossary(G3_TO_G5_GLOSSARY_ENTRIES, 7);
  const total = 1 + 1 + 1 + STRATEGY_ANCHOR_CHARTS.length + G3_TO_G5_GRADE_LIST.length + glossaryChunks.length + 6 + 1;
  const pages: string[] = [];
  let p = 1;

  // P1: Cover
  pages.push(renderPage(renderCoverPageInner(false), p++, total));
  // P2: TOC & Terms
  pages.push(renderPage(renderTocAndTermsInner(), p++, total));
  // P3: 5 Color-Coded Math Roles
  pages.push(renderPage(renderFiveRolesPosterInner(), p++, total));
  // P4-P8: 5 Strategy Anchor Charts
  for (const chart of STRATEGY_ANCHOR_CHARTS) {
    pages.push(renderPage(renderAnchorChartInner(chart), p++, total));
  }
  // P9-P11: 3 Grade Roadmaps & QR Directories
  for (const gradeDef of G3_TO_G5_GRADE_LIST) {
    pages.push(renderPage(renderGradeRoadmapInner(gradeDef), p++, total));
  }
  // P12-P21: 70-Term Bilingual Glossary (7 per page = 10 pages)
  glossaryChunks.forEach((chunk, idx) => {
    pages.push(
      renderPage(renderGlossaryPageInner(chunk, idx, glossaryChunks.length, idx * 7 + 1), p++, total)
    );
  });
  // P22-P27: 3 Spiral Review Packets + Keys
  const reviewSpecs: { spec: ReviewPacketSpec; cls: 'pill-g3' | 'pill-g4' | 'pill-g5'; label: string }[] = [
    { spec: g3, cls: 'pill-g3', label: 'Grade 3 Multi-Unit Review' },
    { spec: g4, cls: 'pill-g4', label: 'Grade 4 Multi-Unit Review' },
    { spec: g5, cls: 'pill-g5', label: 'Grade 5 Multi-Unit Review' },
  ];
  for (const item of reviewSpecs) {
    pages.push(renderPage(renderSpiralStudentInner(item.spec, item.cls, item.label), p++, total, { white: true }));
    pages.push(renderPage(renderSpiralKeyInner(item.spec, item.cls), p++, total));
  }
  // P28: Bilingual Family Letter
  pages.push(renderPage(renderFamilyLetterInner(), p++, total));

  return wrapPdfDocument('Elementary Math Studio - Grades 3-5 Bilingual Companion Bundle', pages);
}

export function buildPreviewHtml(): string {
  const { g5 } = makeSpiralPackets();
  const firstGlossaryChunk = G3_TO_G5_GLOSSARY_ENTRIES.slice(0, 7);
  const total = 6;
  const pages = [
    renderPage(renderCoverPageInner(false), 1, total, { watermark: true }),
    renderPage(renderTocAndTermsInner(), 2, total, { watermark: true }),
    renderPage(renderFiveRolesPosterInner(), 3, total, { watermark: true }),
    renderPage(renderAnchorChartInner(STRATEGY_ANCHOR_CHARTS[1]), 4, total, { watermark: true }),
    renderPage(renderGlossaryPageInner(firstGlossaryChunk, 0, 10, 1), 5, total, { watermark: true }),
    renderPage(renderSpiralStudentInner(g5, 'pill-g5', 'Grade 5 Sample Review'), 6, total, {
      watermark: true,
      white: true,
    }),
  ];
  return wrapPdfDocument('Elementary Math Studio - Watermarked Bundle Preview', pages);
}

export type CoverVariant = 'bundle' | 'sampler' | 'thumb-anchors' | 'thumb-glossary';

export function buildCoverHtml(variant: CoverVariant): string {
  let body = '';

  if (variant === 'bundle' || variant === 'sampler') {
    const isSampler = variant === 'sampler';
    body = `<div class="canvas">
      ${isSampler ? '<div class="ribbon">FREE SAMPLE</div>' : ''}
      <div>
        <div class="top-bar"${isSampler ? ' style="padding-right:165px;"' : ''}>
          <div class="brand-pill">Elementary Math Studio</div>
          <div class="grade-pills">
            <span class="gp gp-3">G3</span>
            <span class="gp gp-4">G4</span>
            <span class="gp gp-5">G5</span>
          </div>
        </div>
        <h1 class="hero-title">${isSampler ? 'Free Bilingual <span>Math Sampler</span>' : 'Grades 3–5 <span>Bilingual Math</span> Companion'}</h1>
        <p class="hero-sub">${isSampler ? '4-Page Preview · 5 Math Role Colors, Box Division Anchor Chart &amp; Spiral Check' : 'Family Guide · 5-Color Anchor Charts · 70-Term EN/ES Glossary · Live QR Studios'}</p>
      </div>

      <div class="mockup-stage">
        <div class="sheet-card" style="width:880px;display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:18px;font-weight:900;color:#0f766e;text-transform:uppercase;letter-spacing:0.06em;">5 Color-Coded Math Roles</span>
            <span style="font-size:16px;font-weight:800;color:#475569;">English &amp; Español</span>
          </div>
          <div class="role-chip-row">
            <div class="role-mini rm-slate">Whole<br/><span style="font-size:12px;font-weight:700;">Entero</span></div>
            <div class="role-mini rm-amber">Divisor<br/><span style="font-size:12px;font-weight:700;">Décimos</span></div>
            <div class="role-mini rm-emerald">Answer<br/><span style="font-size:12px;font-weight:700;">Cociente</span></div>
            <div class="role-mini rm-rose">Subtract<br/><span style="font-size:12px;font-weight:700;">Producto</span></div>
            <div class="role-mini rm-indigo">Carry / r/d<br/><span style="font-size:12px;font-weight:700;">Residuo</span></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr auto;gap:14px;align-items:center;">
            <div style="width:100%;">${STRATEGY_ANCHOR_CHARTS[isSampler ? 2 : 1].svgDiagram}</div>
            <div style="background:#f5f1ea;border:2px solid #dfd7cb;border-radius:16px;padding:12px;display:flex;flex-direction:column;align-items:center;gap:6px;">
              ${renderQrSvg(toFullUrl(isSampler ? '/division?mode=demo' : '/'), 132)}
              <span style="font-size:14px;font-weight:900;color:#0f766e;">Scan Live!</span>
              <span style="font-size:11px;font-weight:700;color:#475569;">Zero Logins</span>
            </div>
          </div>
        </div>
      </div>

      <div class="bottom-strip">
        <div class="bottom-stat"><strong>${isSampler ? '4' : '28'}</strong><span>Print-Ready Pages</span></div>
        <div class="bottom-stat"><strong>${isSampler ? 'EN/ES' : '70'}</strong><span>${isSampler ? 'Bilingual Poster' : 'Glossary Terms'}</span></div>
        <div class="bottom-stat"><strong>27</strong><span>Free QR Studios</span></div>
        <div class="bottom-stat"><strong>${isSampler ? '$0' : 'Zero'}</strong><span>${isSampler ? 'Free Download' : 'Ads or Logins'}</span></div>
      </div>
    </div>`;
  } else if (variant === 'thumb-anchors') {
    body = `<div class="canvas">
      <div>
        <div class="top-bar">
          <div class="brand-pill">What’s Inside · Part 1</div>
          <div class="grade-pills"><span class="gp gp-3">G3</span><span class="gp gp-4">G4</span><span class="gp gp-5">G5</span></div>
        </div>
        <h1 class="hero-title" style="font-size:54px;">5 Full-Page <span>Bilingual</span> Anchor Charts</h1>
        <p class="hero-sub">Crisp vector diagrams with English &amp; Español steps + parent prompts + QR codes.</p>
      </div>
      <div class="mockup-stage" style="display:grid;grid-template-columns:1fr 1fr;gap:18px;align-content:center;">
        <div class="sheet-card" style="padding:14px;">
          <div style="font-size:15px;font-weight:900;color:#b45309;margin-bottom:6px;">1. Equal Groups &amp; Split Arrays</div>
          ${STRATEGY_ANCHOR_CHARTS[0].svgDiagram}
        </div>
        <div class="sheet-card" style="padding:14px;">
          <div style="font-size:15px;font-weight:900;color:#0f766e;margin-bottom:6px;">2. Area Model &amp; Standard Algorithm</div>
          ${STRATEGY_ANCHOR_CHARTS[1].svgDiagram}
        </div>
        <div class="sheet-card" style="padding:14px;">
          <div style="font-size:15px;font-weight:900;color:#4f46e5;margin-bottom:6px;">3. Box Division w/ Fractions</div>
          ${STRATEGY_ANCHOR_CHARTS[2].svgDiagram}
        </div>
        <div class="sheet-card" style="padding:14px;">
          <div style="font-size:15px;font-weight:900;color:#065f46;margin-bottom:6px;">4. Equivalent &amp; Unlike Fractions</div>
          ${STRATEGY_ANCHOR_CHARTS[3].svgDiagram}
        </div>
      </div>
      <div class="bottom-strip">
        <div style="font-size:21px;font-weight:800;line-height:1.25;">+ Chart 5: <span style="color:#5eead4;">Decimal Place Value (×10 / ÷10) &amp; Volume Layers</span></div>
        <span style="background:#5eead4;color:#0f172a;padding:9px 18px;border-radius:999px;font-size:17px;font-weight:900;white-space:nowrap;flex-shrink:0;">CCSS Aligned</span>
      </div>
    </div>`;
  } else {
    const sampleTerms = G3_TO_G5_GLOSSARY_ENTRIES.slice(0, 4);
    body = `<div class="canvas">
      <div>
        <div class="top-bar">
          <div class="brand-pill">What’s Inside · Part 2</div>
          <div class="grade-pills"><span class="gp gp-5">70 Terms</span></div>
        </div>
        <h1 class="hero-title" style="font-size:52px;">Bilingual Glossary, <span>QR Roadmaps</span> &amp; Reviews</h1>
        <p class="hero-sub">Every English ↔ Spanish math term paired with an example and live studio QR code.</p>
      </div>
      <div class="mockup-stage" style="display:flex;flex-direction:column;gap:14px;width:100%;">
        ${sampleTerms
          .map(
            (term) => `<div class="sheet-card" style="width:100%;padding:14px 18px;display:flex;align-items:center;justify-content:space-between;gap:14px;border-left:10px solid #0f766e;">
              <div>
                <div style="font-size:23px;font-weight:900;color:#0f172a;">${escapeHtml(term.termEn)} <span style="color:#0f766e;">↔ ${escapeHtml(term.termEs)}</span></div>
                <div style="font-size:16px;color:#334155;margin:2px 0;"><strong>EN:</strong> ${escapeHtml(term.defEn)}</div>
                <div style="font-size:15px;color:#475569;"><strong>ES:</strong> ${escapeHtml(term.defEs)}</div>
              </div>
              <div style="background:#faf7f2;border:2px solid #dfd7cb;border-radius:12px;padding:6px;flex-shrink:0;">
                ${renderQrSvg(toFullUrl(term.unitRefs[0]?.studioPath ?? '/'), 78)}
              </div>
            </div>`
          )
          .join('')}
      </div>
      <div class="bottom-strip">
        <div class="bottom-stat"><strong>21</strong><span>Unit Roadmaps</span></div>
        <div class="bottom-stat"><strong>3</strong><span>Spiral Reviews + Keys</span></div>
        <div class="bottom-stat"><strong>EN/ES</strong><span>Family Letter</span></div>
        <div class="bottom-stat"><strong>100%</strong><span>Print-Ready</span></div>
      </div>
    </div>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Elementary Math Cover - ${escapeHtml(variant)}</title>
  <style>${COVER_BASE_CSS}</style>
</head>
<body>${body}</body>
</html>`;
}

export type PinterestPinVariant =
  | 'box-division'
  | 'five-roles'
  | 'area-model'
  | 'bilingual-glossary'
  | 'unlike-fractions'
  | 'decimals-volume'
  | 'sku2-box-division-pack'
  | 'sku3-g3-fractions-line'
  | 'sku4-g4-multiply-fractions'
  | 'sku5-g5-geometry-coords';

export interface PinterestPinQueueEntry {
  id: string;
  filename: string;
  week: number;
  store: 'tpt' | 'gumroad';
  title: string;
  description: string;
  altText: string;
  destinationUrl: string;
  status: 'published' | 'queued';
  publishedAt: string | null;
  pinUrl: string | null;
}

export interface PinterestAutomationState {
  boardName: string;
  boardUrl: string;
  evergreenRotationDays: number;
  pins: PinterestPinQueueEntry[];
}

const PIN_BASE_CSS = `
  * { box-sizing: border-box; }
  html, body {
    width: 1000px;
    height: 1500px;
    margin: 0;
    padding: 0;
    overflow: hidden;
    font-family: ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    font-variant-numeric: tabular-nums;
    background-color: #faf7f2;
    background-image: radial-gradient(#dfd7cb 2px, transparent 2px);
    background-size: 24px 24px;
    color: #0f172a;
  }
  .pin-canvas {
    position: relative;
    width: 1000px;
    height: 1500px;
    padding: 50px 52px 46px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 20px;
  }
  .pin-top-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .pin-brand {
    display: inline-flex;
    align-items: center;
    background: #0f766e;
    color: #ffffff;
    font-size: 22px;
    font-weight: 800;
    padding: 11px 24px;
    border-radius: 999px;
  }
  .pin-tag {
    display: inline-flex;
    align-items: center;
    padding: 10px 22px;
    border-radius: 999px;
    font-size: 21px;
    font-weight: 900;
    letter-spacing: 0.04em;
    white-space: nowrap;
  }
  .pin-tag-free { background: #be123c; color: #ffffff; }
  .pin-tag-bundle { background: #0f172a; color: #5eead4; }
  .pin-grade-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 4px;
  }
  .gp {
    padding: 8px 18px;
    border-radius: 999px;
    color: #ffffff;
    font-size: 20px;
    font-weight: 900;
  }
  .gp-3 { background: #b45309; }
  .gp-4 { background: #4f46e5; }
  .gp-5 { background: #0f766e; }
  .gp-es { background: #ccfbf1; color: #0f766e; border: 2px solid #99f6e4; }
  .pin-title {
    margin: 14px 0 8px;
    font-size: 62px;
    font-weight: 900;
    line-height: 1.05;
    letter-spacing: -0.03em;
    color: #0f172a;
  }
  .pin-title span { color: #0f766e; }
  .pin-subtitle {
    margin: 0;
    font-size: 28px;
    font-weight: 700;
    line-height: 1.28;
    color: #334155;
  }
  .pin-card {
    background: #ffffff;
    border: 3px solid #dfd7cb;
    border-radius: 26px;
    padding: 24px 26px;
    box-shadow: 0 18px 36px rgba(15, 23, 42, 0.1);
  }
  .pin-card svg {
    width: 100%;
    height: auto;
    display: block;
  }
  .pin-steps {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin-top: 18px;
  }
  .pin-step {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    background: #f5f1ea;
    border: 2px solid #dfd7cb;
    border-radius: 16px;
    padding: 13px 16px;
    font-size: 21px;
    line-height: 1.3;
    color: #1e293b;
  }
  .pin-step-num {
    width: 34px;
    height: 34px;
    border-radius: 999px;
    background: #0f766e;
    color: #ffffff;
    font-size: 19px;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-top: 2px;
  }
  .pin-role-stack {
    display: flex;
    flex-direction: column;
    gap: 14px;
    flex: 1 1 auto;
    justify-content: center;
  }
  .pin-role-card {
    border-radius: 22px;
    padding: 18px 24px;
    border: 3px solid transparent;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .rm-slate { background: #eef2f6; border-color: #cbd5e1; color: #1e293b; }
  .rm-amber { background: #fef3c7; border-color: #f59e0b; color: #92400e; }
  .rm-emerald { background: #d1fae5; border-color: #10b981; color: #065f46; }
  .rm-rose { background: #ffe4e6; border-color: #fb7185; color: #9f1239; }
  .rm-indigo { background: #e0e7ff; border-color: #6366f1; color: #3730a3; }
  .pin-qr-row {
    background: #ffffff;
    border: 3px solid #dfd7cb;
    border-radius: 22px;
    padding: 18px 22px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
  }
  .pin-qr-box {
    background: #faf7f2;
    border: 2px solid #dfd7cb;
    border-radius: 16px;
    padding: 10px;
    flex-shrink: 0;
  }
  .pin-footer-bar {
    background: #0f172a;
    color: #ffffff;
    border-radius: 24px;
    padding: 20px 28px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }
  .pin-stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .pin-stat strong {
    font-size: 32px;
    font-weight: 900;
    color: #5eead4;
    line-height: 1.05;
  }
  .pin-stat span {
    font-size: 16px;
    font-weight: 700;
    color: #e2e8f0;
  }
  .pin-top-stripe {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 14px;
    background: linear-gradient(90deg, #b45309 0%, #4f46e5 50%, #0f766e 100%);
  }
  .pin-vocab-stack {
    display: flex;
    flex-direction: column;
    gap: 15px;
    flex: 1 1 auto;
    justify-content: center;
  }
  .pin-vocab-card {
    background: #ffffff;
    border: 2.5px solid #dfd7cb;
    border-left: 12px solid #0f766e;
    border-radius: 20px;
    padding: 16px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    box-shadow: 0 10px 22px rgba(15, 23, 42, 0.08);
  }
  .pin-vocab-card.v-amber { border-left-color: #f59e0b; }
  .pin-vocab-card.v-emerald { border-left-color: #10b981; }
  .pin-vocab-card.v-rose { border-left-color: #fb7185; }
  .pin-vocab-card.v-indigo { border-left-color: #6366f1; }
`;

export function buildPinterestPinHtml(variant: PinterestPinVariant): string {
  let body = '';

  if (variant === 'box-division') {
    body = `<div class="pin-canvas">
      <div class="pin-top-stripe"></div>
      <div>
        <div class="pin-top-bar">
          <div class="pin-brand">Elementary Math Studio</div>
          <div class="pin-tag pin-tag-free">FREE 4-PAGE SAMPLER</div>
        </div>
        <h1 class="pin-title">Box Division With <span>Fractional Remainders</span></h1>
        <p class="pin-subtitle">Turn tricky long division into clean visual carries &amp; <strong>r/d</strong> mixed numbers — in English &amp; Español!</p>
        <div class="pin-grade-row">
          <span class="gp gp-4">Grade 4</span>
          <span class="gp gp-5">Grade 5</span>
          <span class="gp gp-es">EN + ES</span>
        </div>
      </div>

      <div class="pin-card">
        <div style="font-size:20px;font-weight:900;color:#0f766e;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:12px;">Example Anchor Chart · 145 ÷ 4 = 36 1/4</div>
        ${STRATEGY_ANCHOR_CHARTS[2].svgDiagram}
        <div class="pin-steps">
          <div class="pin-step"><span class="pin-step-num">1</span><div><strong>One digit per box:</strong> Divide, multiply &amp; subtract inside each place value.</div></div>
          <div class="pin-step"><span class="pin-step-num">2</span><div><strong>Carry leftovers in indigo:</strong> Move the remainder up to join the next box.</div></div>
          <div class="pin-step"><span class="pin-step-num">3</span><div><strong>Check r &lt; d, write r/d:</strong> 1 &lt; 4, so the exact answer is <strong>36 1/4</strong>!</div></div>
        </div>
      </div>

      <div class="pin-qr-row">
        <div style="display:flex;flex-direction:column;gap:6px;">
          <span style="font-size:17px;font-weight:900;color:#0f766e;text-transform:uppercase;letter-spacing:0.06em;">Scan for Free Live Demo</span>
          <strong style="font-size:29px;color:#0f172a;line-height:1.15;">Model 145 ÷ 4 step-by-step on your smartboard!</strong>
          <span style="font-size:20px;color:#475569;font-weight:700;">elementarymath.org · 100% Free · Zero Student Logins</span>
        </div>
        <div class="pin-qr-box">
          ${renderQrSvg(toFullUrl('/division?mode=demo'), 130)}
        </div>
      </div>

      <div class="pin-footer-bar">
        <div class="pin-stat"><strong>4</strong><span>Free PDF Pages</span></div>
        <div class="pin-stat"><strong>EN/ES</strong><span>Bilingual Chart</span></div>
        <div class="pin-stat"><strong>CCSS</strong><span>4.NBT.6 · 5.NF.3</span></div>
        <div class="pin-stat"><strong>$0</strong><span>Download Now</span></div>
      </div>
    </div>`;
  } else if (variant === 'five-roles') {
    const roles = [
      { cls: 'rm-slate', badge: '1 · SLATE / PIZARRA', title: 'Dividend · Whole · Base Value', es: 'Dividendo · Entero · Valor base', ex: '768 in 768 ÷ 24' },
      { cls: 'rm-amber', badge: '2 · AMBER / ÁMBAR', title: 'Divisor · Tenths · Key Parameter', es: 'Divisor · Décimos · Parámetro clave', ex: '24 in 768 ÷ 24' },
      { cls: 'rm-emerald', badge: '3 · EMERALD / ESMERALDA', title: 'Quotient · Hundredths · Answer', es: 'Cociente · Centésimos · Respuesta', ex: '32 in 768 ÷ 24 = 32' },
      { cls: 'rm-rose', badge: '4 · ROSE / ROSA', title: 'Product · Thousandths · Subtract', es: 'Producto · Milésimos · Cantidad restada', ex: '− 72 · 6 × 30 = 180' },
      { cls: 'rm-indigo', badge: '5 · INDIGO / ÍNDIGO', title: 'Remainder · Carry · r/d · 0s', es: 'Residuo · Llevada · Ceros agregados', ex: '1/4 · carry 2 · 680' },
    ];
    body = `<div class="pin-canvas">
      <div class="pin-top-stripe"></div>
      <div>
        <div class="pin-top-bar">
          <div class="pin-brand">Elementary Math Studio</div>
          <div class="pin-tag pin-tag-free">FREE POSTER</div>
        </div>
        <h1 class="pin-title">5 Color-Coded <span>Math Roles</span> Poster</h1>
        <p class="pin-subtitle">Same colors across Grades 3, 4 &amp; 5 so multilingual learners spot meaning fast!</p>
        <div class="pin-grade-row">
          <span class="gp gp-3">Grade 3</span>
          <span class="gp gp-4">Grade 4</span>
          <span class="gp gp-5">Grade 5</span>
          <span class="gp gp-es">English + Español</span>
        </div>
      </div>

      <div class="pin-role-stack">
        ${roles
          .map(
            (r) => `<div class="pin-role-card ${r.cls}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                <span style="font-size:16px;font-weight:900;letter-spacing:0.06em;">${escapeHtml(r.badge)}</span>
                <span style="background:rgba(255,255,255,0.85);border-radius:999px;padding:4px 14px;font-size:16px;font-weight:800;">${escapeHtml(r.ex)}</span>
              </div>
              <div style="font-size:31px;font-weight:900;line-height:1.15;">${escapeHtml(r.title)}</div>
              <div style="font-size:23px;font-weight:700;opacity:0.9;">${escapeHtml(r.es)}</div>
            </div>`
          )
          .join('\n')}
      </div>

      <div class="pin-qr-row">
        <div style="display:flex;flex-direction:column;gap:5px;">
          <span style="font-size:17px;font-weight:900;color:#0f766e;text-transform:uppercase;letter-spacing:0.06em;">Includes Free 4-Page Sampler</span>
          <strong style="font-size:27px;color:#0f172a;line-height:1.15;">Post by your whiteboard or tuck inside student folders!</strong>
          <span style="font-size:19px;color:#475569;font-weight:700;">Matches 27 free zero-login studios at elementarymath.org</span>
        </div>
        <div class="pin-qr-box">
          ${renderQrSvg(toFullUrl('/'), 122)}
        </div>
      </div>

      <div class="pin-footer-bar">
        <div class="pin-stat"><strong>G3–5</strong><span>All One System</span></div>
        <div class="pin-stat"><strong>EN/ES</strong><span>Bilingual Ready</span></div>
        <div class="pin-stat"><strong>27</strong><span>Free Studios</span></div>
        <div class="pin-stat"><strong>$0</strong><span>Free Poster</span></div>
      </div>
    </div>`;
  } else if (variant === 'area-model') {
    body = `<div class="pin-canvas">
      <div class="pin-top-stripe"></div>
      <div>
        <div class="pin-top-bar">
          <div class="pin-brand">Elementary Math Studio</div>
          <div class="pin-tag pin-tag-bundle">28-PAGE BUNDLE</div>
        </div>
        <h1 class="pin-title">Area Model <span>→</span> Standard Algorithm</h1>
        <p class="pin-subtitle">Show students <strong>why</strong> carries and the placeholder zero work — side by side in EN &amp; ES!</p>
        <div class="pin-grade-row">
          <span class="gp gp-4">Grade 4</span>
          <span class="gp gp-5">Grade 5</span>
          <span class="gp gp-es">CCSS 4.NBT.5 · 5.NBT.5</span>
        </div>
      </div>

      <div class="pin-card">
        <div style="font-size:20px;font-weight:900;color:#0f766e;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:12px;">Bilingual Anchor Chart · 34 × 26 = 884</div>
        ${STRATEGY_ANCHOR_CHARTS[1].svgDiagram}
        <div class="pin-steps">
          <div class="pin-step"><span class="pin-step-num">1</span><div><strong>Ones row (6 × 34):</strong> 6 × 4 = 24 (write 4, carry 2). 6 × 3 + 2 = 20 → <strong>204</strong>.</div></div>
          <div class="pin-step"><span class="pin-step-num">2</span><div><strong>Placeholder 0:</strong> Drop the indigo <strong>0</strong> because you multiply by <strong>20</strong>, not 2.</div></div>
          <div class="pin-step"><span class="pin-step-num">3</span><div><strong>Tens row + sum:</strong> 20 × 34 = <strong>680</strong>. Add 204 + 680 = <strong>884</strong>!</div></div>
        </div>
      </div>

      <div class="pin-qr-row">
        <div style="display:flex;flex-direction:column;gap:5px;">
          <span style="font-size:17px;font-weight:900;color:#0f766e;text-transform:uppercase;letter-spacing:0.06em;">Plus 4 More Bilingual Charts</span>
          <strong style="font-size:27px;color:#0f172a;line-height:1.15;">70-term EN/ES glossary, QR roadmaps &amp; 3 spiral reviews!</strong>
          <span style="font-size:19px;color:#475569;font-weight:700;">Includes interactive Step-Through Demo QR codes · Zero logins</span>
        </div>
        <div class="pin-qr-box">
          ${renderQrSvg(toFullUrl('/unit-4/multiply?mode=demo'), 126)}
        </div>
      </div>

      <div class="pin-footer-bar">
        <div class="pin-stat"><strong>28</strong><span>Print Pages</span></div>
        <div class="pin-stat"><strong>5</strong><span>Anchor Charts</span></div>
        <div class="pin-stat"><strong>70</strong><span>EN/ES Terms</span></div>
        <div class="pin-stat"><strong>3</strong><span>Spiral Reviews</span></div>
      </div>
    </div>`;
  } else if (variant === 'unlike-fractions') {
    body = `<div class="pin-canvas">
      <div class="pin-top-stripe"></div>
      <div>
        <div class="pin-top-bar">
          <div class="pin-brand">Elementary Math Studio</div>
          <div class="pin-tag pin-tag-free">FREE 4-PAGE SAMPLER</div>
        </div>
        <h1 class="pin-title">Equivalent &amp; <span>Unlike Fractions</span> Strip Model</h1>
        <p class="pin-subtitle">Show why <strong>1/2 + 1/3 = 5/6</strong> (and NOT 2/5!) using color-coded strips in EN &amp; ES.</p>
        <div class="pin-grade-row">
          <span class="gp gp-3">Grade 3</span>
          <span class="gp gp-4">Grade 4</span>
          <span class="gp gp-5">Grade 5</span>
          <span class="gp gp-es">EN + ES</span>
        </div>
      </div>

      <div class="pin-card">
        <div style="font-size:20px;font-weight:900;color:#0f766e;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:12px;">Bilingual Strip Model · 1/2 + 1/3 = 5/6</div>
        ${STRATEGY_ANCHOR_CHARTS[3].svgDiagram}
        <div class="pin-steps">
          <div class="pin-step"><span class="pin-step-num">1</span><div><strong>Find same-size pieces:</strong> Turn halves &amp; thirds into <strong>sixths (6)</strong>.</div></div>
          <div class="pin-step"><span class="pin-step-num">2</span><div><strong>Rename both strips:</strong> <strong>1/2 = 3/6</strong> and <strong>1/3 = 2/6</strong>.</div></div>
          <div class="pin-step"><span class="pin-step-num">3</span><div><strong>Add numerators only:</strong> 3/6 + 2/6 = <strong>5/6</strong> — keep the sixths!</div></div>
        </div>
      </div>

      <div class="pin-qr-row">
        <div style="display:flex;flex-direction:column;gap:5px;">
          <span style="font-size:17px;font-weight:900;color:#0f766e;text-transform:uppercase;letter-spacing:0.06em;">Scan for Free Live Demo</span>
          <strong style="font-size:27px;color:#0f172a;line-height:1.15;">Compare fraction strips live on your smartboard!</strong>
          <span style="font-size:19px;color:#475569;font-weight:700;">elementarymath.org · 100% Free · Zero Student Logins</span>
        </div>
        <div class="pin-qr-box">
          ${renderQrSvg(toFullUrl('/unit-6/unlike-fractions?mode=demo'), 126)}
        </div>
      </div>

      <div class="pin-footer-bar">
        <div class="pin-stat"><strong>G3–5</strong><span>All Fractions</span></div>
        <div class="pin-stat"><strong>EN/ES</strong><span>Bilingual Steps</span></div>
        <div class="pin-stat"><strong>CCSS</strong><span>3.NF.3 · 5.NF.1</span></div>
        <div class="pin-stat"><strong>$0</strong><span>Free Sampler</span></div>
      </div>
    </div>`;
  } else if (variant === 'decimals-volume') {
    body = `<div class="pin-canvas">
      <div class="pin-top-stripe"></div>
      <div>
        <div class="pin-top-bar">
          <div class="pin-brand">Elementary Math Studio</div>
          <div class="pin-tag pin-tag-bundle">28-PAGE BUNDLE</div>
        </div>
        <h1 class="pin-title">Decimal Place Value <span>(×10 / ÷10)</span> &amp; Volume</h1>
        <p class="pin-subtitle">Watch digits shift across the decimal point &amp; count 3D prism layers clearly!</p>
        <div class="pin-grade-row">
          <span class="gp gp-5">Grade 5</span>
          <span class="gp gp-es">CCSS 5.NBT.A · 5.MD.C</span>
        </div>
      </div>

      <div class="pin-card">
        <div style="font-size:20px;font-weight:900;color:#0f766e;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:12px;">Bilingual Anchor Chart · 4.67 × 10 = 46.7</div>
        ${STRATEGY_ANCHOR_CHARTS[4].svgDiagram}
        <div class="pin-steps">
          <div class="pin-step"><span class="pin-step-num">1</span><div><strong>Digits shift, point stays:</strong> For <strong>×10</strong>, shift every digit 1 place LEFT.</div></div>
          <div class="pin-step"><span class="pin-step-num">2</span><div><strong>Color-coded places:</strong> Ones (slate), Tenths (amber), Hundredths (emerald).</div></div>
          <div class="pin-step"><span class="pin-step-num">3</span><div><strong>3D volume in layers:</strong> Find base area (<strong>l × w</strong>), then multiply by height!</div></div>
        </div>
      </div>

      <div class="pin-qr-row">
        <div style="display:flex;flex-direction:column;gap:5px;">
          <span style="font-size:17px;font-weight:900;color:#0f766e;text-transform:uppercase;letter-spacing:0.06em;">Part of 28-Page Bundle</span>
          <strong style="font-size:27px;color:#0f172a;line-height:1.15;">5 anchor charts, 70 EN/ES terms &amp; 3 spiral reviews!</strong>
          <span style="font-size:19px;color:#475569;font-weight:700;">Interactive Step-Through Demo QR codes · Zero logins</span>
        </div>
        <div class="pin-qr-box">
          ${renderQrSvg(toFullUrl('/decimals/place-value?mode=demo'), 126)}
        </div>
      </div>

      <div class="pin-footer-bar">
        <div class="pin-stat"><strong>28</strong><span>Print Pages</span></div>
        <div class="pin-stat"><strong>5</strong><span>Anchor Charts</span></div>
        <div class="pin-stat"><strong>70</strong><span>EN/ES Terms</span></div>
        <div class="pin-stat"><strong>3</strong><span>Spiral Reviews</span></div>
      </div>
    </div>`;
  } else if (variant === 'sku2-box-division-pack') {
    body = `<div class="pin-canvas">
      <div class="pin-top-stripe"></div>
      <div>
        <div class="pin-top-bar">
          <div class="pin-brand">Elementary Math Studio</div>
          <div class="pin-tag" style="background:#b45309;color:#ffffff;">$5 SKILL PACK</div>
        </div>
        <h1 class="pin-title">5th Grade <span>Box Division</span> &amp; Remainders</h1>
        <p class="pin-subtitle">Print-and-go <strong>8-page Bilingual EN/ES</strong> packet with worked answer keys &amp; live QR demo!</p>
        <div class="pin-grade-row">
          <span class="gp gp-5">Grade 5</span>
          <span class="gp gp-es">5.NBT.B.6 · 5.NF.B.3</span>
          <span class="gp gp-es">EN + ES</span>
        </div>
      </div>

      <div class="pin-card">
        <div style="font-size:20px;font-weight:900;color:#0f766e;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:12px;">Inside the 8-Page Bilingual Pack · 145 ÷ 4 = 36 1/4</div>
        ${STRATEGY_ANCHOR_CHARTS[2].svgDiagram}
        <div class="pin-steps">
          <div class="pin-step"><span class="pin-step-num">1</span><div><strong>Bilingual EN/ES Anchor Chart:</strong> Step-by-step box carries &amp; <strong>r &lt; d</strong> remainder check.</div></div>
          <div class="pin-step"><span class="pin-step-num">2</span><div><strong>6 Ready-to-Print Pages:</strong> Scaffolded practice problems + error-analysis checks.</div></div>
          <div class="pin-step"><span class="pin-step-num">3</span><div><strong>2 Worked Answer Key Pages:</strong> Complete step-by-step keys for fast grading &amp; feedback.</div></div>
        </div>
      </div>

      <div class="pin-qr-row">
        <div style="display:flex;flex-direction:column;gap:5px;">
          <span style="font-size:17px;font-weight:900;color:#b45309;text-transform:uppercase;letter-spacing:0.06em;">Pairs With Free Live Studio</span>
          <strong style="font-size:27px;color:#0f172a;line-height:1.15;">Project Box Division live — zero student logins!</strong>
          <span style="font-size:19px;color:#475569;font-weight:700;">elementarymath.org · 100% Print-Ready PDF</span>
        </div>
        <div class="pin-qr-box">
          ${renderQrSvg(toFullUrl('/division?mode=demo'), 126)}
        </div>
      </div>

      <div class="pin-footer-bar">
        <div class="pin-stat"><strong>8</strong><span>Print Pages</span></div>
        <div class="pin-stat"><strong>EN/ES</strong><span>Bilingual Pack</span></div>
        <div class="pin-stat"><strong>2</strong><span>Worked Keys</span></div>
        <div class="pin-stat"><strong>$5</strong><span>Skill Pack</span></div>
      </div>
    </div>`;
  } else if (variant === 'sku3-g3-fractions-line') {
    const numberLineSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 220">
      <rect x="0" y="0" width="680" height="220" rx="14" fill="#FAF7F2" stroke="#DFD7CB" stroke-width="2"/>
      <text x="340" y="30" text-anchor="middle" font-size="14" font-weight="900" fill="#B45309">FRACTIONS ON A NUMBER LINE (0 TO 2) · FOURTHS</text>
      <!-- Highlighted jump arcs from 0 to 5/4 -->
      <path d="M 60 112 Q 95 66 130 112" fill="none" stroke="#F59E0B" stroke-width="3.5"/>
      <path d="M 130 112 Q 165 66 200 112" fill="none" stroke="#F59E0B" stroke-width="3.5"/>
      <path d="M 200 112 Q 235 66 270 112" fill="none" stroke="#F59E0B" stroke-width="3.5"/>
      <path d="M 270 112 Q 305 66 340 112" fill="none" stroke="#F59E0B" stroke-width="3.5"/>
      <path d="M 340 112 Q 375 66 410 112" fill="none" stroke="#10B981" stroke-width="4"/>
      <text x="200" y="72" text-anchor="middle" font-size="12" font-weight="900" fill="#92400E">+1/4 · +1/4 · +1/4 · +1/4 = 1 whole</text>
      <text x="375" y="72" text-anchor="middle" font-size="12" font-weight="900" fill="#065F46">+1/4</text>
      <!-- Main axis line -->
      <line x1="42" y1="114" x2="638" y2="114" stroke="#0F172A" stroke-width="4"/>
      <polygon points="644,114 631,106 631,122" fill="#0F172A"/>
      <!-- Whole ticks 0, 1, 2 -->
      <line x1="60" y1="92" x2="60" y2="136" stroke="#1E293B" stroke-width="4"/>
      <line x1="340" y1="90" x2="340" y2="138" stroke="#6366F1" stroke-width="4"/>
      <line x1="620" y1="90" x2="620" y2="138" stroke="#1E293B" stroke-width="4"/>
      <!-- Fourth ticks -->
      <line x1="130" y1="101" x2="130" y2="127" stroke="#475569" stroke-width="2.5"/>
      <line x1="200" y1="101" x2="200" y2="127" stroke="#475569" stroke-width="2.5"/>
      <line x1="270" y1="101" x2="270" y2="127" stroke="#475569" stroke-width="2.5"/>
      <line x1="410" y1="100" x2="410" y2="128" stroke="#10B981" stroke-width="3.5"/>
      <line x1="480" y1="101" x2="480" y2="127" stroke="#475569" stroke-width="2.5"/>
      <line x1="550" y1="101" x2="550" y2="127" stroke="#475569" stroke-width="2.5"/>
      <!-- Highlighted point 5/4 -->
      <circle cx="410" cy="114" r="10" fill="#D1FAE5" stroke="#10B981" stroke-width="3.5"/>
      <!-- Fraction labels -->
      <text x="60" y="158" text-anchor="middle" font-size="14" font-weight="900" fill="#1E293B">0/4</text>
      <text x="130" y="158" text-anchor="middle" font-size="14" font-weight="800" fill="#475569">1/4</text>
      <text x="200" y="158" text-anchor="middle" font-size="14" font-weight="800" fill="#475569">2/4</text>
      <text x="270" y="158" text-anchor="middle" font-size="14" font-weight="800" fill="#475569">3/4</text>
      <text x="340" y="158" text-anchor="middle" font-size="14" font-weight="900" fill="#3730A3">4/4</text>
      <text x="410" y="158" text-anchor="middle" font-size="15" font-weight="900" fill="#065F46">5/4</text>
      <text x="480" y="158" text-anchor="middle" font-size="14" font-weight="800" fill="#475569">6/4</text>
      <text x="550" y="158" text-anchor="middle" font-size="14" font-weight="800" fill="#475569">7/4</text>
      <text x="620" y="158" text-anchor="middle" font-size="14" font-weight="900" fill="#1E293B">8/4</text>
      <!-- Whole & mixed pills -->
      <rect x="38" y="172" width="44" height="28" rx="8" fill="#EEF2F6" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="60" y="191" text-anchor="middle" font-size="14" font-weight="900" fill="#1E293B">0</text>
      <rect x="304" y="172" width="66" height="28" rx="8" fill="#E0E7FF" stroke="#6366F1" stroke-width="1.5"/>
      <text x="337" y="191" text-anchor="middle" font-size="13.5" font-weight="900" fill="#3730A3">1 whole</text>
      <rect x="378" y="172" width="64" height="28" rx="8" fill="#D1FAE5" stroke="#10B981" stroke-width="2"/>
      <text x="410" y="191" text-anchor="middle" font-size="14" font-weight="900" fill="#065F46">1 1/4</text>
      <rect x="598" y="172" width="44" height="28" rx="8" fill="#EEF2F6" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="620" y="191" text-anchor="middle" font-size="14" font-weight="900" fill="#1E293B">2</text>
    </svg>`;
    body = `<div class="pin-canvas">
      <div class="pin-top-stripe"></div>
      <div>
        <div class="pin-top-bar">
          <div class="pin-brand">Elementary Math Studio</div>
          <div class="pin-tag" style="background:#b45309;color:#ffffff;">$3.50 TASK CARDS</div>
        </div>
        <h1 class="pin-title">3rd Grade <span>Fractions on a Number Line</span></h1>
        <p class="pin-subtitle">16 print-and-go <strong>task cards + answer key</strong> covering unit jumps from 0 to 2!</p>
        <div class="pin-grade-row">
          <span class="gp gp-3">Grade 3</span>
          <span class="gp gp-es">CCSS 3.NF.A.2</span>
          <span class="gp gp-es">Math Centers</span>
        </div>
      </div>

      <div class="pin-card">
        <div style="font-size:20px;font-weight:900;color:#b45309;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:12px;">Visual Number Line Example · 5/4 = 1 1/4</div>
        ${numberLineSvg}
        <div class="pin-steps">
          <div class="pin-step"><span class="pin-step-num" style="background:#b45309;">1</span><div><strong>16 Hands-On Task Cards:</strong> Plot unit &amp; non-unit fractions across 0–1 and 0–2 lines.</div></div>
          <div class="pin-step"><span class="pin-step-num" style="background:#b45309;">2</span><div><strong>Perfect for Math Centers:</strong> Scoot games, small groups, early finishers &amp; test prep.</div></div>
          <div class="pin-step"><span class="pin-step-num" style="background:#b45309;">3</span><div><strong>Full Answer Key Included:</strong> Fast self-checking or quick teacher grading!</div></div>
        </div>
      </div>

      <div class="pin-qr-row">
        <div style="display:flex;flex-direction:column;gap:5px;">
          <span style="font-size:17px;font-weight:900;color:#b45309;text-transform:uppercase;letter-spacing:0.06em;">Pairs With Free Live Studio</span>
          <strong style="font-size:27px;color:#0f172a;line-height:1.15;">Jump fractions on a 0–3 number line — zero logins!</strong>
          <span style="font-size:19px;color:#475569;font-weight:700;">elementarymath.org · 100% Print-Ready PDF</span>
        </div>
        <div class="pin-qr-box">
          ${renderQrSvg(toFullUrl('/g3/unit-5/fractions-number-line?mode=demo'), 126)}
        </div>
      </div>

      <div class="pin-footer-bar">
        <div class="pin-stat"><strong>16</strong><span>Task Cards</span></div>
        <div class="pin-stat"><strong>0–2</strong><span>Number Lines</span></div>
        <div class="pin-stat"><strong>Key</strong><span>Included</span></div>
        <div class="pin-stat"><strong>$3.50</strong><span>Grab Now</span></div>
      </div>
    </div>`;
  } else if (variant === 'sku4-g4-multiply-fractions') {
    body = `<div class="pin-canvas">
      <div class="pin-top-stripe"></div>
      <div>
        <div class="pin-top-bar">
          <div class="pin-brand">Elementary Math Studio</div>
          <div class="pin-tag" style="background:#4f46e5;color:#ffffff;">$3.50 TASK CARDS</div>
        </div>
        <h1 class="pin-title">4th Grade <span>Multiply Fractions</span> × Whole Numbers</h1>
        <p class="pin-subtitle">16 print-and-go <strong>task cards + recording sheet &amp; key</strong> using repeated fraction groups!</p>
        <div class="pin-grade-row">
          <span class="gp gp-4">Grade 4</span>
          <span class="gp gp-es">CCSS 4.NF.B.4</span>
          <span class="gp gp-es">Math Centers</span>
        </div>
      </div>

      <div class="pin-card">
        <div style="font-size:20px;font-weight:900;color:#4f46e5;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:12px;">Repeated Groups Model · 3 × 2/5 = 6/5 = 1 1/5</div>
        ${buildSku4MultiplyFractionsSvg()}
        <div class="pin-steps">
          <div class="pin-step"><span class="pin-step-num" style="background:#4f46e5;">1</span><div><strong>Repeated addition bars:</strong> See <strong>3 × 2/5</strong> as <strong>2/5 + 2/5 + 2/5</strong> equal jumps.</div></div>
          <div class="pin-step"><span class="pin-step-num" style="background:#4f46e5;">2</span><div><strong>Unit-fraction links:</strong> Count <strong>6 copies of 1/5</strong> to build <strong>6/5</strong> and regroup to <strong>1 1/5</strong>.</div></div>
          <div class="pin-step"><span class="pin-step-num" style="background:#4f46e5;">3</span><div><strong>16 Cards + Answer Key:</strong> Ready for math centers, Scoot, small groups &amp; test prep!</div></div>
        </div>
      </div>

      <div class="pin-qr-row">
        <div style="display:flex;flex-direction:column;gap:5px;">
          <span style="font-size:17px;font-weight:900;color:#4f46e5;text-transform:uppercase;letter-spacing:0.06em;">Pairs With Free Live Studio</span>
          <strong style="font-size:27px;color:#0f172a;line-height:1.15;">Model whole × fraction bars live — zero logins!</strong>
          <span style="font-size:19px;color:#475569;font-weight:700;">elementarymath.org · 100% Print-Ready PDF</span>
        </div>
        <div class="pin-qr-box">
          ${renderQrSvg(toFullUrl('/g4/unit-3/fraction-operations?mode=demo'), 126)}
        </div>
      </div>

      <div class="pin-footer-bar">
        <div class="pin-stat"><strong>16</strong><span>Task Cards</span></div>
        <div class="pin-stat"><strong>4.NF.B.4</strong><span>CCSS Aligned</span></div>
        <div class="pin-stat"><strong>Key</strong><span>Included</span></div>
        <div class="pin-stat"><strong>$3.50</strong><span>Grab Now</span></div>
      </div>
    </div>`;
  } else if (variant === 'sku5-g5-geometry-coords') {
    const coordPlaneSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 232">
      <rect x="0" y="0" width="680" height="232" rx="14" fill="#FAF7F2" stroke="#DFD7CB" stroke-width="2"/>
      <text x="340" y="28" text-anchor="middle" font-size="13.5" font-weight="900" fill="#0F766E">FIRST QUADRANT COORDINATE PLANE · ORDERED PAIRS (x, y)</text>
      <!-- Grid 5x5: origin at (76, 194), step 46x28 -> x: 76..306, y: 54..194 -->
      <rect x="76" y="54" width="230" height="140" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <!-- Vertical grid lines -->
      <line x1="122" y1="54" x2="122" y2="194" stroke="#E2E8F0" stroke-width="1.5"/>
      <line x1="168" y1="54" x2="168" y2="194" stroke="#E2E8F0" stroke-width="1.5"/>
      <line x1="214" y1="54" x2="214" y2="194" stroke="#E2E8F0" stroke-width="1.5"/>
      <line x1="260" y1="54" x2="260" y2="194" stroke="#E2E8F0" stroke-width="1.5"/>
      <!-- Horizontal grid lines -->
      <line x1="76" y1="82" x2="306" y2="82" stroke="#E2E8F0" stroke-width="1.5"/>
      <line x1="76" y1="110" x2="306" y2="110" stroke="#E2E8F0" stroke-width="1.5"/>
      <line x1="76" y1="138" x2="306" y2="138" stroke="#E2E8F0" stroke-width="1.5"/>
      <line x1="76" y1="166" x2="306" y2="166" stroke="#E2E8F0" stroke-width="1.5"/>
      <!-- Dashed projection guides for A(1,2) -> (122,138) and B(3,4) -> (214,82) -->
      <line x1="122" y1="194" x2="122" y2="138" stroke="#F59E0B" stroke-width="2" stroke-dasharray="4 3"/>
      <line x1="76" y1="138" x2="122" y2="138" stroke="#F59E0B" stroke-width="2" stroke-dasharray="4 3"/>
      <line x1="214" y1="194" x2="214" y2="82" stroke="#6366F1" stroke-width="2" stroke-dasharray="4 3"/>
      <line x1="76" y1="82" x2="214" y2="82" stroke="#6366F1" stroke-width="2" stroke-dasharray="4 3"/>
      <!-- Segment A to B -->
      <line x1="122" y1="138" x2="214" y2="82" stroke="#0F766E" stroke-width="3" stroke-dasharray="6 4"/>
      <!-- Axes -->
      <line x1="76" y1="194" x2="322" y2="194" stroke="#0F172A" stroke-width="3"/>
      <polygon points="328,194 316,188 316,200" fill="#0F172A"/>
      <line x1="76" y1="194" x2="76" y2="44" stroke="#0F172A" stroke-width="3"/>
      <polygon points="76,38 70,50 82,50" fill="#0F172A"/>
      <text x="336" y="199" font-size="14" font-weight="900" fill="#0F766E">x</text>
      <text x="88" y="48" text-anchor="start" font-size="14" font-weight="900" fill="#0F766E">y</text>
      <!-- X axis labels -->
      <text x="76" y="214" text-anchor="middle" font-size="12.5" font-weight="800" fill="#334155">0</text>
      <text x="122" y="214" text-anchor="middle" font-size="12.5" font-weight="800" fill="#334155">1</text>
      <text x="168" y="214" text-anchor="middle" font-size="12.5" font-weight="800" fill="#334155">2</text>
      <text x="214" y="214" text-anchor="middle" font-size="12.5" font-weight="800" fill="#334155">3</text>
      <text x="260" y="214" text-anchor="middle" font-size="12.5" font-weight="800" fill="#334155">4</text>
      <text x="306" y="214" text-anchor="middle" font-size="12.5" font-weight="800" fill="#334155">5</text>
      <!-- Y axis labels -->
      <text x="62" y="170" text-anchor="end" font-size="12.5" font-weight="800" fill="#334155">1</text>
      <text x="62" y="142" text-anchor="end" font-size="12.5" font-weight="800" fill="#334155">2</text>
      <text x="62" y="114" text-anchor="end" font-size="12.5" font-weight="800" fill="#334155">3</text>
      <text x="62" y="86" text-anchor="end" font-size="12.5" font-weight="800" fill="#334155">4</text>
      <text x="62" y="58" text-anchor="end" font-size="12.5" font-weight="800" fill="#334155">5</text>
      <!-- Origin dot -->
      <circle cx="76" cy="194" r="4.5" fill="#0F172A"/>
      <!-- Point A (1, 2) -->
      <circle cx="122" cy="138" r="8" fill="#FEF3C7" stroke="#D97706" stroke-width="3.5"/>
      <text x="134" y="143" font-size="13.5" font-weight="900" fill="#92400E">A (1, 2)</text>
      <!-- Point B (3, 4) -->
      <circle cx="214" cy="82" r="8" fill="#E0E7FF" stroke="#4F46E5" stroke-width="3.5"/>
      <text x="226" y="87" font-size="13.5" font-weight="900" fill="#3730A3">B (3, 4)</text>
      <!-- Rule callout card -->
      <rect x="378" y="56" width="272" height="140" rx="14" fill="#FFFFFF" stroke="#0F766E" stroke-width="2"/>
      <rect x="378" y="56" width="272" height="34" rx="12" fill="#CCFBF1"/>
      <rect x="378" y="76" width="272" height="14" fill="#CCFBF1"/>
      <text x="514" y="78" text-anchor="middle" font-size="14" font-weight="900" fill="#0F766E">Rule: Go Right, Then Up</text>
      <text x="398" y="114" font-size="13.5" font-weight="800" fill="#1E293B">• x-coordinate → right from 0</text>
      <text x="398" y="143" font-size="13.5" font-weight="800" fill="#1E293B">• y-coordinate ↑ up from 0</text>
      <text x="398" y="172" font-size="13.5" font-weight="900" fill="#3730A3">• Origin = (0, 0)</text>
    </svg>`;
    body = `<div class="pin-canvas">
      <div class="pin-top-stripe"></div>
      <div>
        <div class="pin-top-bar">
          <div class="pin-brand">Elementary Math Studio</div>
          <div class="pin-tag" style="background:#0f766e;color:#ffffff;">$3.50 TASK CARDS</div>
        </div>
        <h1 class="pin-title">5th Grade <span>Geometry</span> Coordinate Plane Cards</h1>
        <p class="pin-subtitle">8 print-and-go <strong>task cards + gridded recording sheet &amp; key</strong> for Quadrant I ordered pairs!</p>
        <div class="pin-grade-row">
          <span class="gp gp-5">Grade 5</span>
          <span class="gp gp-es">CCSS 5.G.A.2</span>
          <span class="gp gp-es">Graph Paper Included</span>
        </div>
      </div>

      <div class="pin-card">
        <div style="font-size:20px;font-weight:900;color:#0f766e;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:12px;">Coordinate Plane Reference · Points A (1, 2) &amp; B (3, 4)</div>
        ${coordPlaneSvg}
        <div class="pin-steps">
          <div class="pin-step"><span class="pin-step-num" style="background:#0f766e;">1</span><div><strong>8 Classroom-Ready Cards:</strong> Plot points, interpret <strong>(x, y)</strong> pairs &amp; analyze 2D patterns.</div></div>
          <div class="pin-step"><span class="pin-step-num" style="background:#0f766e;">2</span><div><strong>Gridded Recording Sheet:</strong> Quadrant I coordinate grids inside every response box (1–8)!</div></div>
          <div class="pin-step"><span class="pin-step-num" style="background:#0f766e;">3</span><div><strong>Educator Answer Key:</strong> Complete key + B&amp;W print-friendly PDF for easy prep.</div></div>
        </div>
      </div>

      <div class="pin-qr-row">
        <div style="display:flex;flex-direction:column;gap:5px;">
          <span style="font-size:17px;font-weight:900;color:#0f766e;text-transform:uppercase;letter-spacing:0.06em;">Pairs With Free Live Studio</span>
          <strong style="font-size:27px;color:#0f172a;line-height:1.15;">Tap to plot ordered pairs live — zero logins!</strong>
          <span style="font-size:19px;color:#475569;font-weight:700;">elementarymath.org · 100% Print-Ready PDF</span>
        </div>
        <div class="pin-qr-box">
          ${renderQrSvg(toFullUrl('/unit-7/coordinate-plane?mode=demo'), 126)}
        </div>
      </div>

      <div class="pin-footer-bar">
        <div class="pin-stat"><strong>8</strong><span>Task Cards</span></div>
        <div class="pin-stat"><strong>5.G.A.2</strong><span>CCSS Aligned</span></div>
        <div class="pin-stat"><strong>Grids</strong><span>Supplied</span></div>
        <div class="pin-stat"><strong>$3.50</strong><span>Grab Now</span></div>
      </div>
    </div>`;
  } else {
    const sampleTerms = G3_TO_G5_GLOSSARY_ENTRIES.slice(0, 5);
    const accentClasses = ['', 'v-amber', 'v-emerald', 'v-rose', 'v-indigo'];
    body = `<div class="pin-canvas">
      <div class="pin-top-stripe"></div>
      <div>
        <div class="pin-top-bar">
          <div class="pin-brand">Elementary Math Studio</div>
          <div class="pin-tag pin-tag-bundle">28-PAGE BUNDLE</div>
        </div>
        <h1 class="pin-title">70-Term <span>Bilingual</span> Math Glossary</h1>
        <p class="pin-subtitle">English ↔ Español cards with examples, grade badges &amp; scannable live studio QR codes!</p>
        <div class="pin-grade-row">
          <span class="gp gp-3">Grade 3</span>
          <span class="gp gp-4">Grade 4</span>
          <span class="gp gp-5">Grade 5</span>
          <span class="gp gp-es">ELL Friendly</span>
        </div>
      </div>

      <div class="pin-vocab-stack">
        ${sampleTerms
          .map(
            (term, idx) => `<div class="pin-vocab-card ${accentClasses[idx] ?? ''}">
              <div style="display:flex;flex-direction:column;gap:4px;min-width:0;">
                <div style="font-size:27px;font-weight:900;color:#0f172a;line-height:1.15;">${escapeHtml(term.termEn)} <span style="color:#0f766e;">↔ ${escapeHtml(term.termEs)}</span></div>
                <div style="font-size:18px;color:#334155;line-height:1.28;"><strong>EN:</strong> ${escapeHtml(term.defEn)}</div>
                <div style="font-size:18px;color:#475569;line-height:1.28;"><strong>ES:</strong> ${escapeHtml(term.defEs)}</div>
              </div>
              <div style="background:#faf7f2;border:2px solid #dfd7cb;border-radius:14px;padding:8px;flex-shrink:0;">
                ${renderQrSvg(toFullUrl(term.unitRefs[0]?.studioPath ?? '/'), 86)}
              </div>
            </div>`
          )
          .join('\n')}
      </div>

      <div class="pin-footer-bar">
        <div class="pin-stat"><strong>70</strong><span>EN/ES Cards</span></div>
        <div class="pin-stat"><strong>21</strong><span>Unit Roadmaps</span></div>
        <div class="pin-stat"><strong>27</strong><span>Free QR Studios</span></div>
        <div class="pin-stat"><strong>EN/ES</strong><span>Family Letter</span></div>
      </div>
    </div>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Elementary Math Pinterest Pin - ${escapeHtml(variant)}</title>
  <style>${PIN_BASE_CSS}</style>
</head>
<body>${body}</body>
</html>`;
}

function buildSku4MultiplyFractionsSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 226">
      <rect x="0" y="0" width="680" height="226" rx="14" fill="#FAF7F2" stroke="#DFD7CB" stroke-width="2"/>
      <text x="340" y="29" text-anchor="middle" font-size="13.5" font-weight="900" fill="#4F46E5">REPEATED FRACTION GROUPS · 3 × 2/5 = 6/5 = 1 1/5</text>
      <!-- Group 1 -->
      <rect x="36" y="48" width="128" height="46" rx="8" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2.5"/>
      <line x1="100" y1="48" x2="100" y2="94" stroke="#F59E0B" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="68" y="76" text-anchor="middle" font-size="15" font-weight="900" fill="#92400E">1/5</text>
      <text x="132" y="76" text-anchor="middle" font-size="15" font-weight="900" fill="#92400E">1/5</text>
      <text x="100" y="112" text-anchor="middle" font-size="12.5" font-weight="900" fill="#92400E">Group 1 · 2/5</text>
      <text x="179" y="78" text-anchor="middle" font-size="24" font-weight="900" fill="#0F172A">+</text>
      <!-- Group 2 -->
      <rect x="194" y="48" width="128" height="46" rx="8" fill="#E0E7FF" stroke="#6366F1" stroke-width="2.5"/>
      <line x1="258" y1="48" x2="258" y2="94" stroke="#6366F1" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="226" y="76" text-anchor="middle" font-size="15" font-weight="900" fill="#3730A3">1/5</text>
      <text x="290" y="76" text-anchor="middle" font-size="15" font-weight="900" fill="#3730A3">1/5</text>
      <text x="258" y="112" text-anchor="middle" font-size="12.5" font-weight="900" fill="#3730A3">Group 2 · 2/5</text>
      <text x="337" y="78" text-anchor="middle" font-size="24" font-weight="900" fill="#0F172A">+</text>
      <!-- Group 3 -->
      <rect x="352" y="48" width="128" height="46" rx="8" fill="#D1FAE5" stroke="#10B981" stroke-width="2.5"/>
      <line x1="416" y1="48" x2="416" y2="94" stroke="#10B981" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="384" y="76" text-anchor="middle" font-size="15" font-weight="900" fill="#065F46">1/5</text>
      <text x="448" y="76" text-anchor="middle" font-size="15" font-weight="900" fill="#065F46">1/5</text>
      <text x="416" y="112" text-anchor="middle" font-size="12.5" font-weight="900" fill="#065F46">Group 3 · 2/5</text>
      <!-- Equals card -->
      <text x="498" y="78" text-anchor="middle" font-size="24" font-weight="900" fill="#0F172A">=</text>
      <rect x="518" y="42" width="128" height="68" rx="12" fill="#D1FAE5" stroke="#10B981" stroke-width="2.5"/>
      <text x="582" y="73" text-anchor="middle" font-size="24" font-weight="900" fill="#065F46">6/5</text>
      <text x="582" y="98" text-anchor="middle" font-size="16" font-weight="900" fill="#3730A3">= 1 1/5</text>
      <!-- Regrouped 2-whole bar below -->
      <text x="36" y="144" font-size="12" font-weight="900" fill="#475569">REGROUPED INTO WHOLES (6 copies of 1/5):</text>
      <rect x="36" y="152" width="290" height="36" rx="7" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
      <rect x="36" y="152" width="116" height="36" rx="5" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5"/>
      <rect x="152" y="152" width="116" height="36" rx="0" fill="#E0E7FF" stroke="#6366F1" stroke-width="1.5"/>
      <rect x="268" y="152" width="58" height="36" rx="0" fill="#D1FAE5" stroke="#10B981" stroke-width="1.5"/>
      <line x1="94" y1="152" x2="94" y2="188" stroke="#92400E" stroke-width="1.2" stroke-dasharray="3 2"/>
      <line x1="210" y1="152" x2="210" y2="188" stroke="#3730A3" stroke-width="1.2" stroke-dasharray="3 2"/>
      <text x="181" y="209" text-anchor="middle" font-size="12" font-weight="900" fill="#0F172A">1 whole (5/5)</text>
      <!-- Second whole bar (only 1/5 filled) -->
      <rect x="356" y="152" width="290" height="36" rx="7" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <rect x="356" y="152" width="58" height="36" rx="5" fill="#D1FAE5" stroke="#10B981" stroke-width="1.5"/>
      <line x1="414" y1="152" x2="414" y2="188" stroke="#CBD5E1" stroke-width="1.5"/>
      <line x1="472" y1="152" x2="472" y2="188" stroke="#CBD5E1" stroke-width="1.5"/>
      <line x1="530" y1="152" x2="530" y2="188" stroke="#CBD5E1" stroke-width="1.5"/>
      <line x1="588" y1="152" x2="588" y2="188" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="385" y="175" text-anchor="middle" font-size="13" font-weight="900" fill="#065F46">1/5</text>
      <text x="501" y="209" text-anchor="middle" font-size="12" font-weight="800" fill="#065F46">+ 1/5 more = 1 1/5</text>
    </svg>`;
}

export function buildSku4CoverHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Elementary Math SKU 4 Cover - Multiply Fractions by Whole Numbers</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      width: 1000px;
      height: 1000px;
      margin: 0;
      padding: 0;
      overflow: hidden;
      font-family: ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      font-variant-numeric: tabular-nums;
      background-color: #faf7f2;
      background-image: radial-gradient(#dfd7cb 2px, transparent 2px);
      background-size: 24px 24px;
      color: #0f172a;
    }
    .outer {
      width: 1000px;
      height: 1000px;
      padding: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .card {
      position: relative;
      width: 100%;
      height: 100%;
      background: #ffffff;
      border: 3px solid #dfd7cb;
      border-radius: 30px;
      overflow: hidden;
      padding: 44px 48px 34px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 22px 44px rgba(15, 23, 42, 0.12);
    }
    .top-bar-stripe {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 14px;
      background: linear-gradient(90deg, #0f766e 0%, #4f46e5 100%);
    }
    .pills {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .pill-g4 {
      background: #eef2ff;
      color: #3730a3;
      border: 2.5px solid #6366f1;
      border-radius: 999px;
      padding: 8px 22px;
      font-size: 20px;
      font-weight: 900;
      letter-spacing: 0.03em;
    }
    .pill-meta {
      background: #ccfbf1;
      color: #0f766e;
      border: 2px solid #99f6e4;
      border-radius: 999px;
      padding: 8px 22px;
      font-size: 19px;
      font-weight: 900;
    }
    h1 {
      margin: 18px 0 6px;
      font-size: 62px;
      font-weight: 900;
      line-height: 1.04;
      letter-spacing: -0.03em;
      text-align: center;
      color: #0f172a;
    }
    h1 span { color: #0f766e; }
    .sub {
      margin: 0;
      font-size: 26px;
      font-weight: 700;
      color: #334155;
      text-align: center;
    }
    .diagram-wrap {
      margin: 14px 0;
    }
    .diagram-wrap svg {
      width: 100%;
      height: auto;
      display: block;
    }
    .features {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .feat {
      background: #faf7f2;
      border: 2px solid #dfd7cb;
      border-radius: 16px;
      padding: 13px 18px;
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 21px;
      font-weight: 800;
      color: #1e293b;
    }
    .check {
      width: 32px;
      height: 32px;
      border-radius: 999px;
      background: #0f766e;
      color: #ffffff;
      font-size: 18px;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .check-indigo { background: #4f46e5; }
    .footer {
      border-top: 2px solid #e5ded2;
      padding-top: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 21px;
      font-weight: 900;
      color: #0f766e;
    }
    .logo-mark {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: #0f766e;
    }
    .logo-box {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: #0f766e;
      color: #ffffff;
      font-size: 20px;
      font-weight: 900;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
  </style>
</head>
<body>
  <div class="outer">
    <div class="card">
      <div class="top-bar-stripe"></div>
      <div>
        <div class="pills">
          <span class="pill-g4">GRADE 4 · CCSS 4.NF.B.4</span>
          <span class="pill-meta">16 Items · Printable PDF</span>
        </div>
        <h1>Multiply Fractions by <span>Whole Numbers</span></h1>
        <p class="sub">16 Printable Task Cards · Classroom-Ready PDF</p>
      </div>
      <div class="diagram-wrap">
        ${buildSku4MultiplyFractionsSvg()}
      </div>
      <div class="features">
        <div class="feat"><span class="check">✓</span>16 Ready-to-Print Items</div>
        <div class="feat"><span class="check check-indigo">✓</span>Student Recording Sheet</div>
        <div class="feat"><span class="check">✓</span>Complete Answer Key</div>
        <div class="feat"><span class="check check-indigo">✓</span>B&amp;W Print-Friendly</div>
      </div>
      <div class="footer">
        <span class="logo-mark"><span class="logo-box">E</span>Elementary Math Studio</span>
        <span style="color:#475569;font-size:19px;">elementarymath.org</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function buildInitialPinterestState(): PinterestAutomationState {
  return {
    boardName: 'Grades 3–5 Math Anchor Charts & Freebies',
    boardUrl: 'https://www.pinterest.com/davefazzino/grades-35-math-anchor-charts-freebies/',
    evergreenRotationDays: 21,
    pins: [
      {
        id: 'pin_01',
        filename: 'pin_01_box_division_1000x1500.png',
        week: 1,
        store: 'tpt',
        title: 'FREE Box Division Anchor Chart with Fractional Remainders (EN/ES)',
        description:
          'Help Grades 4 and 5 students master long division with clean visual carries and fractional remainders (r/d)! This free 4-page Bilingual Math Sampler includes the 5 Color-Coded Math Roles Poster (English & Spanish), the Box Division Anchor Chart (145 ÷ 4 = 36 1/4), a Grade 5 Spiral Review mini-check, and QR codes linking to free zero-login interactive demos. CCSS 4.NBT.B.6, 5.NBT.B.6, 5.NF.B.3. #4thGradeMath #5thGradeMath #MathAnchorCharts #BilingualMath #BoxDivision #TeacherFreebie',
        altText:
          'Vertical Warm Classroom Notebook anchor chart showing Box Division for 145 divided by 4 equals 36 and 1/4, with indigo carries, three step-by-step instructions, and a QR code for a free interactive math demo.',
        destinationUrl:
          'https://www.teacherspayteachers.com/Product/FREE-Grades-3-5-Bilingual-Math-Anchor-Chart-Roles-Poster-Spiral-Sampler-18950071',
        status: 'published',
        publishedAt: '2026-12-24',
        pinUrl: 'https://www.pinterest.com/pin/317222367527773726/',
      },
      {
        id: 'pin_02',
        filename: 'pin_02_five_roles_1000x1500.png',
        week: 1,
        store: 'gumroad',
        title: 'FREE 5 Color-Coded Math Roles Classroom Poster (Grades 3–5 EN/ES)',
        description:
          'Give multilingual learners and upper-elementary students one consistent color system for every unit! Slate = Whole/Dividend, Amber = Divisor/Tenths, Emerald = Answer/Quotient, Rose = Product/Subtracted, Indigo = Carry/Remainder. Grab this free 4-page Bilingual Math Sampler with printable poster, Box Division chart, and QR codes to 27 free, ad-free interactive math studios. #ElementaryMath #Grades3to5 #ELLSupport #BilingualClassroom #MathPosters #FreePrintable',
        altText:
          'Five color-coded bilingual math role cards (Slate, Amber, Emerald, Rose, Indigo) in English and Spanish for Grades 3 to 5 with examples and a QR code to free interactive math studios.',
        destinationUrl: 'https://elementarymathstudio.gumroad.com/l/mazlw',
        status: 'published',
        publishedAt: '2026-12-24',
        pinUrl: 'https://www.pinterest.com/pin/317222367527773728/',
      },
      {
        id: 'pin_07',
        filename: 'pin_07_sku2_box_division_pack_1000x1500.png',
        week: 2,
        store: 'tpt',
        title: '5th Grade Box Division & Fractional Remainders Bilingual Pack ($5)',
        description:
          'Ready-to-print 8-page Bilingual EN/ES packet teaching Box Division with clean carries and fractional remainders (q r/d)! Includes a bilingual anchor chart, 6 scaffolded practice and error-analysis pages, 2 complete worked Answer Key pages, and QR support linking to a free zero-login live smartboard demo. CCSS 5.NBT.B.6, 5.NF.B.3. #5thGradeMath #BoxDivision #LongDivision #BilingualMath #ELLMath #MathWorksheets',
        altText:
          'Vertical Warm Classroom Notebook promotional pin for an 8-page $5 bilingual 5th grade Box Division packet showing 145 divided by 4 equals 36 and 1/4, step highlights, worked answer keys, and a QR code.',
        destinationUrl:
          'https://www.teacherspayteachers.com/Product/5th-Grade-Box-Division-Fractional-Remainders-Bilingual-ENES-5NBTB6-18952567',
        status: 'queued',
        publishedAt: null,
        pinUrl: null,
      },
      {
        id: 'pin_08',
        filename: 'pin_08_sku3_g3_fractions_line_1000x1500.png',
        week: 3,
        store: 'gumroad',
        title: '3rd Grade Fractions on a Number Line Task Cards | 16 Cards + Key',
        description:
          'Make fractions from 0 to 2 click for Grade 3 students with 16 print-and-go Task Cards plus a full Answer Key! Ideal for math centers, Scoot, small-group intervention, and CCSS 3.NF.A.2 test prep — paired with a free zero-login interactive number-line demo at elementarymath.org. #3rdGradeMath #FractionsOnANumberLine #MathCenters #TaskCards #ElementaryMath #Grade3Fractions',
        altText:
          'Vertical Warm Classroom Notebook promotional pin for 16 Grade 3 Fractions on a Number Line task cards with answer key showing a 0 to 2 fourths number line highlighting 5/4 equals 1 and 1/4 and a QR code.',
        destinationUrl: 'https://elementarymathstudio.gumroad.com/l/ucyraa',
        status: 'queued',
        publishedAt: null,
        pinUrl: null,
      },
      {
        id: 'pin_09',
        filename: 'pin_09_sku4_g4_multiply_fractions_1000x1500.png',
        week: 4,
        store: 'tpt',
        title: '4th Grade Multiply Fractions by Whole Numbers Task Cards (4.NF.B.4)',
        description:
          'Help Grade 4 students see multiplying fractions by whole numbers as repeated equal groups (3 × 2/5 = 6/5 = 1 1/5)! Includes 16 print-and-go Task Cards, a Student Recording Sheet, full Answer Key, and a matching free zero-login live visual studio at elementarymath.org. #4thGradeMath #MultiplyingFractions #TaskCards #MathCenters #CCSS4NFB4 #ElementaryMath',
        altText:
          'Vertical Warm Classroom Notebook promotional pin for 16 Grade 4 Multiply Fractions by Whole Numbers task cards showing repeated 2/5 groups summing to 6/5 equals 1 and 1/5 with regrouped whole bars and a QR code.',
        destinationUrl:
          'https://www.teacherspayteachers.com/Product/4th-Grade-Multiply-Fractions-by-Whole-Numbers-Task-Cards-16-Cards-4NFB4-18953410',
        status: 'queued',
        publishedAt: null,
        pinUrl: null,
      },
      {
        id: 'pin_10',
        filename: 'pin_10_sku5_g5_geometry_coords_1000x1500.png',
        week: 5,
        store: 'gumroad',
        title: '5th Grade Geometry Task Cards — Coordinate Plane (5.G.A.2)',
        description:
          'Build Quadrant I coordinate plane fluency with 8 print-and-go 5th Grade Geometry Task Cards, a Gridded Student Recording Sheet (grids inside every response box 1–8!), and a complete Answer Key! Perfect for math centers, small groups, and CCSS 5.G.A.2 test prep — paired with a free zero-login live coordinate plane studio at elementarymath.org. #5thGradeMath #CoordinatePlane #GeometryTaskCards #CCSS5GA2 #MathCenters #ElementaryMath',
        altText:
          'Vertical Warm Classroom Notebook promotional pin for 8 Grade 5 Geometry Coordinate Plane task cards with gridded recording sheet and answer key showing points A (1, 2) and B (3, 4) plotted on Quadrant I with a Go Right Then Up rule box and QR code.',
        destinationUrl: 'https://elementarymathstudio.gumroad.com/l/zykac',
        status: 'queued',
        publishedAt: null,
        pinUrl: null,
      },
      {
        id: 'pin_03',
        filename: 'pin_03_area_model_1000x1500.png',
        week: 6,
        store: 'tpt',
        title: 'Area Model to Standard Algorithm Anchor Chart + Bilingual Bundle',
        description:
          'Bridge partial products and standard algorithm multiplication with carries side by side! This 28-page print-ready Grades 3–5 Bilingual Math Companion Bundle includes 5 vector anchor charts (English & Spanish), a 70-term EN/ES glossary with QR codes, 21-unit roadmaps, 3 spiral review packets with answer keys, and a bilingual family letter. CCSS 4.NBT.B.5, 5.NBT.B.5. #MultiplicationStrategies #AreaModel #StandardAlgorithm #5thGradeMath #4thGradeMath #BilingualMath',
        altText:
          'Side-by-side anchor chart comparing the 2x2 area model and the standard algorithm with carried 2 and indigo placeholder zero for 34 times 26 equals 884, plus QR code to live demo.',
        destinationUrl:
          'https://www.teacherspayteachers.com/Product/Grades-3-5-Bilingual-Math-Anchor-Charts-ENES-Glossary-QR-Companion-18950095',
        status: 'queued',
        publishedAt: null,
        pinUrl: null,
      },
      {
        id: 'pin_04',
        filename: 'pin_04_bilingual_glossary_1000x1500.png',
        week: 7,
        store: 'gumroad',
        title: '70-Term Bilingual Math Glossary (EN/ES) with QR Demos | Grades 3–5',
        description:
          'Support English learners and families at home with 70 illustrated English-to-Spanish math vocabulary cards paired with concrete examples, grade badges (G3, G4, G5), and scannable QR codes to free, zero-login interactive visual studios! Part of the 28-page Grades 3–5 Bilingual Math Companion Bundle. #DualLanguage #ELLMath #SpanishMath #Grades3to5 #MathVocabulary #ElementaryTeachers',
        altText:
          'Five illustrated bilingual English and Spanish math vocabulary cards with color-coded left bars, definitions, and QR codes linking to interactive visual math studios.',
        destinationUrl: 'https://elementarymathstudio.gumroad.com/l/ljadkb',
        status: 'queued',
        publishedAt: null,
        pinUrl: null,
      },
      {
        id: 'pin_05',
        filename: 'pin_05_unlike_fractions_1000x1500.png',
        week: 8,
        store: 'tpt',
        title: 'Equivalent & Unlike Fractions Strip Model Chart (EN/ES) | Free Sampler',
        description:
          'Help Grades 3–5 students see WHY 1/2 + 1/3 equals 5/6 instead of 2/5! Grab our free 4-page Bilingual Math Sampler with the 5 Color-Coded Math Roles Poster, Box Division Anchor Chart, Grade 5 Spiral Check, and QR codes linking straight to free, zero-login fraction strip and division visual demos. CCSS 3.NF.A.3, 4.NF.A.1, 5.NF.A.1. #FractionsAnchorChart #5thGradeMath #4thGradeMath #BilingualMath #TeacherFreebie #ElementaryMath',
        altText:
          'Vertical bilingual fraction strip anchor chart showing 1/2 equals 3/6 and 1/3 equals 2/6 summing to 5/6 with three clear steps and a QR code for a free interactive demo.',
        destinationUrl:
          'https://www.teacherspayteachers.com/Product/FREE-Grades-3-5-Bilingual-Math-Anchor-Chart-Roles-Poster-Spiral-Sampler-18950071',
        status: 'queued',
        publishedAt: null,
        pinUrl: null,
      },
      {
        id: 'pin_06',
        filename: 'pin_06_decimals_volume_1000x1500.png',
        week: 9,
        store: 'gumroad',
        title: 'Decimal Place Value (×10 / ÷10) & Volume Anchor Chart | Grades 3–5',
        description:
          'Teach students that digits shift across the decimal point (never move the dot!) and visualize 3D prism volume layer by layer! Featured inside our 28-page Grades 3–5 Bilingual Math Companion Bundle alongside 4 more vector anchor charts, 70 EN/ES vocabulary cards, 21-unit QR roadmaps, 3 spiral review packets + keys, and a bilingual family letter. CCSS 5.NBT.A.1–3, 5.MD.C.3–5. #DecimalPlaceValue #Volume5thGrade #5thGradeMath #MathAnchorCharts #ELLMath #BilingualClassroom',
        altText:
          'Vertical anchor chart showing 4.67 times 10 shifting digits one place left to 46.7 with color-coded Ones, Tenths, and Hundredths columns plus a 3D prism volume layer guide and QR code.',
        destinationUrl: 'https://elementarymathstudio.gumroad.com/l/ljadkb',
        status: 'queued',
        publishedAt: null,
        pinUrl: null,
      },
    ],
  };
}

export function buildPinterestSundayQueue(): string {
  const state = buildInitialPinterestState();
  const sections = state.pins
    .map((pin) => {
      const statusBadge = pin.status === 'published' ? 'PUBLISHED' : 'QUEUED';
      const storeLabel = pin.store === 'tpt' ? 'TpT' : 'Gumroad';
      return `## Week ${pin.week} — ${pin.id.replace('_', ' ').toUpperCase()} (${statusBadge}) · ${storeLabel}
- **Image:** \`store-kit/out/covers/${pin.filename}\`
- **Board:** \`${state.boardName}\`
- **Destination URL:** ${pin.destinationUrl}
- **Title:** ${pin.title}
- **Description:** ${pin.description}
- **Alt Text:** ${pin.altText}`;
    })
    .join('\n\n');

  return `# Elementary Math Studio — 10-Pin Sunday Night Pinterest Queue

Post 1 vertical **1000×1500 px (2:3)** Pin every Sunday evening (7:00 PM America/New_York) when Grades 3–5 teachers plan their week. Keep every Pin pointing to **the board \`${state.boardName}\`**.

---

${sections}

## Week 10+ — Evergreen Rotation Rule
Once all queued Pins are published, the automation rotates back to the Pin with the oldest \`publishedAt\` date that is at least **${state.evergreenRotationDays} days old**, refreshing the SEO title and description variation while keeping the exact live destination URL (or picks up any newly added SKU #2/#3 Pins first).
`;
}

export function buildStoreListingFiles(): Record<string, string> {
  return {
    'gumroad_free_sampler.md': `# Gumroad Free Listing — SKU 0

**Title:** FREE Grades 3–5 Bilingual Math Sampler — 5-Color Strategy Roles, Box Division Chart & Spiral Check

**Price:** \$0 (Pay what you want — suggested \$0)

**Files to Attach:**
- \`01_ElementaryMath_Free_Sampler_Grades_3-5.pdf\` (4 pages)
- Cover image: \`covers/cover_free_sampler_1000x1000.png\`

**Description (Copy & Paste):**

Give your Grades 3, 4, and 5 students (and families!) an instant visual boost with this **free 4-page Bilingual Math Sampler** from Elementary Math Studio (elementarymath.org).

### What’s Included (4 Ready-to-Print Pages)
- **Page 1 — Cover & Quick Overview** with scannable QR code to 27 free, zero-data interactive math studios
- **Page 2 — The 5 Color-Coded Math Roles Classroom Poster (English & Español)** — Slate, Amber, Emerald, Rose, and Indigo roles that stay consistent across every grade
- **Page 3 — Box Division with Fractional Remainders Anchor Chart (EN / ES)** — step-by-step carries, remainder check (\`r < d\`), mixed-number form (\`36 1/4\`), parent questions, and a live Step-Through Demo QR code
- **Page 4 — Sample Grade 5 Multi-Unit Spiral Review Mini-Check** — 4 problems with graph-paper work boxes and compact answer key

### Safe & Privacy-First Classroom Companion
Every QR code opens directly on **elementarymath.org** — 100% free, ad-free, no student logins, no cookies, and no tracking.

More Bilingual Math Packs from Elementary Math Studio:
- 5th Grade Box Division & Fractional Remainders (EN/ES, \$5): https://elementarymathstudio.gumroad.com/l/lguitk
- 5th Grade Geometry Task Cards — Coordinate Plane, 8 Cards (\$3.50): https://elementarymathstudio.gumroad.com/l/zykac
- 4th Grade Multiply Fractions by Whole Numbers Task Cards — 16 Cards (\$3.50): https://elementarymathstudio.gumroad.com/l/kondit
- 3rd Grade Fractions on a Number Line Task Cards — 16 Cards + Key (\$3.50): https://elementarymathstudio.gumroad.com/l/ucyraa
- Complete 28-Page Grades 3–5 Bilingual Companion Bundle (\$19): https://elementarymathstudio.gumroad.com/l/ljadkb

Questions? Email hello@elementarymath.org (school/district inquiries: schools@elementarymath.org).

*Independent educator-created resource; aligned to Common Core State Standards and not affiliated with, sponsored by, or endorsed by any curriculum publisher, NGA Center, or CCSSO.*
*Common Core State Standards: © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.*
`,

    'gumroad_paid_bundle.md': `# Gumroad Paid Listing — SKU 1

**Title:** Grades 3–5 Bilingual Math Family Guide, 5-Color Anchor Charts & QR Companion Bundle (28 Pages)

**Price:** \$19

**Files to Attach:**
- Main PDF: \`02_ElementaryMath_Grades_3-5_Bilingual_Companion_Bundle.pdf\` (28 pages)
- Cover + Gallery:
  - \`covers/cover_bundle_1000x1000.png\`
  - \`covers/thumb_01_anchor_charts_1000x1000.png\`
  - \`covers/thumb_02_glossary_qr_1000x1000.png\`
- Preview PDF (optional preview link): \`03_ElementaryMath_Bundle_Preview_Watermarked.pdf\`

**Description (Copy & Paste):**

Connect your whiteboard, multilingual learners, and families at home with this **28-page print-ready Grades 3–5 Bilingual Math Companion Bundle** — aligned to Common Core State Standards (CCSS) and compatible with major Grades 3–5 math curricula, with scannable QR codes linking straight to **27 free, zero-data interactive math studios** at elementarymath.org!

### What’s Inside (28 US Letter Print-Ready Pages)
- **Master 5 Color-Coded Math Roles Poster (EN / ES):** Consistent Slate, Amber, Emerald, Rose, and Indigo math roles for walls and student folders.
- **5 Full-Page Bilingual Strategy Anchor Charts (Vector Crisp Diagrams):**
  1. Equal Groups & Split Tile Arrays (Grade 3)
  2. Area Model & Standard Algorithm Multiplication with Carries (Grades 4–5)
  3. Box Division with Fractional Remainders \`q r/d\` (Grades 4–5)
  4. Equivalent & Unlike Fractions Strip Model (Grades 3–5)
  5. Decimal Place Value (\`×10 / ÷10\`) & Volume Layers (Grades 4–5)
- **Grades 3, 4 & 5 Unit Roadmaps & 27-Studio QR Directories:** All 21 units organized with CCSS standards and direct QR codes.
- **Complete 70-Term Bilingual English ↔ Spanish Math Glossary:** Illustrated vocabulary cards with grade badges (G3 / G4 / G5), role color bars, definitions in English and Español, concrete examples, and live studio QR codes.
- **3 Multi-Unit Spiral Review Packets + Full Teacher Answer Keys:** Ready-to-copy 6-problem checks for Grade 3, Grade 4, and Grade 5 with graph-paper work boxes, standards, and coaching hints.
- **Photocopy-Ready Bilingual Family Take-Home Letter (EN / ES):** Drop right into homework folders with teacher fill-in blanks and grade QR codes.

### Zero-Data Student Guarantee
All linked studios at **elementarymath.org** are 100% free, ad-free, cookie-free, and require **zero student accounts or logins**. Works on Chromebooks, iPads, phones, and smartboards.

More Bilingual Math Packs from Elementary Math Studio:
- FREE 4-Page Bilingual Math Sampler (\$0): https://elementarymathstudio.gumroad.com/l/mazlw
- 5th Grade Box Division & Fractional Remainders (EN/ES, \$5): https://elementarymathstudio.gumroad.com/l/lguitk
- 5th Grade Geometry Task Cards — Coordinate Plane, 8 Cards (\$3.50): https://elementarymathstudio.gumroad.com/l/zykac
- 4th Grade Multiply Fractions by Whole Numbers Task Cards — 16 Cards (\$3.50): https://elementarymathstudio.gumroad.com/l/kondit
- 3rd Grade Fractions on a Number Line Task Cards — 16 Cards + Key (\$3.50): https://elementarymathstudio.gumroad.com/l/ucyraa

Questions? Email hello@elementarymath.org (school/district inquiries: schools@elementarymath.org).

### License & Attribution
Single-classroom, non-transferable license for one teacher (print, project, or share in a password-protected classroom portal). Independent educator-created companion; not affiliated with, sponsored by, or endorsed by any curriculum publisher, NGA Center, or CCSSO.

Common Core State Standards: © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.
`,

    'tpt_free_sampler.md': `# TpT Basic Seller — REQUIRED FIRST FREE UPLOAD (SKU 0)

**Title:** FREE Grades 3-5 Bilingual Math Anchor Chart, Math Roles Poster & Spiral Review Sampler

**Price:** FREE (\$0.00)

**Grades:** 3rd, 4th, 5th  
**Subjects:** Math, Bilingual / ESL / ELL, Test Prep  
**Resource Types:** Anchor Charts, Posters, Study Guides, Printables  
**Standards:** 3.OA.A.1, 4.NBT.B.6, 5.NBT.B.6, 5.MD.C.5, 5.NF.B.3

**Upload Files:**
- Resource PDF: \`01_ElementaryMath_Free_Sampler_Grades_3-5.pdf\`
- Main Cover: \`covers/cover_free_sampler_1000x1000.png\`

**Description (Copy & Paste):**

Try out the **Warm Classroom Notebook** visual system with this **free 4-page Grades 3–5 Bilingual Math Sampler**!

Inside this freebie:
1. Cover with direct QR code to 27 free, zero-data interactive math studios at elementarymath.org
2. **5 Color-Coded Math Roles Poster** (English & Español)
3. **Box Division with Fractional Remainders** Bilingual Anchor Chart (\`145 ÷ 4 = 36 1/4\`) + Demo QR code
4. **Grade 5 Multi-Unit Spiral Review Mini-Check** (4 problems + graph work boxes + compact answer key)

Every linked interactive visual is **100% free, ad-free, login-free, and zero-data** for students.

More Bilingual Math Packs from Elementary Math Studio:
- 5th Grade Box Division & Fractional Remainders (EN/ES, \$5.00): https://www.teacherspayteachers.com/Product/5th-Grade-Box-Division-Fractional-Remainders-Bilingual-ENES-5NBTB6-18952567
- 5th Grade Geometry Task Cards — Coordinate Plane, 8 Cards (\$3.50): https://www.teacherspayteachers.com/Product/Geometry-Task-Cards-5th-Grade-18954825
- 4th Grade Multiply Fractions by Whole Numbers Task Cards — 16 Cards (\$3.50): https://www.teacherspayteachers.com/Product/4th-Grade-Multiply-Fractions-by-Whole-Numbers-Task-Cards-16-Cards-4NFB4-18953410
- 3rd Grade Fractions on a Number Line Task Cards — 16 Cards + Key (\$3.50): https://www.teacherspayteachers.com/Product/3rd-Grade-Fractions-on-a-Number-Line-Task-Cards-16-Cards-Key-3NFA2-18950738
- Complete 28-Page Grades 3-5 Bilingual Companion Bundle (\$19.00): https://www.teacherspayteachers.com/Product/Grades-3-5-Bilingual-Math-Anchor-Charts-ENES-Glossary-QR-Companion-18950095

Independent educator-created resource; aligned to Common Core State Standards and compatible with major Grades 3–5 math curricula. Not affiliated with, sponsored by, or endorsed by any curriculum publisher, NGA Center, or CCSSO.

Common Core State Standards: © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.
`,

    'tpt_paid_bundle.md': `# TpT Basic Seller — Paid Flagship Upload (SKU 1)

**Title:** Grades 3-5 Bilingual Math Family Guide, Anchor Charts, 70-Term EN/ES Glossary & QR Spiral Review Bundle

**Price:** \$19.00

**Grades:** 3rd, 4th, 5th  
**Subjects:** Math, Basic Operations, Fractions, Decimals, Bilingual / ESL / ELL  
**Resource Types:** Anchor Charts, Posters, Study Guides, Homework, Printables, Scaffolded Notes  
**Standards:** 3.OA.A.1–3, 3.MD.C.7, 3.NF.A.3, 4.NBT.B.5–6, 4.NF.A.1, 5.NBT.A.1–3, 5.NBT.B.5–6, 5.NF.A.1, 5.NF.B.3, 5.MD.C.3–5

**Upload Files:**
- Main Resource PDF: \`02_ElementaryMath_Grades_3-5_Bilingual_Companion_Bundle.pdf\` (28 pages)
- Preview PDF: \`03_ElementaryMath_Bundle_Preview_Watermarked.pdf\` (6 watermarked pages)
- Cover Image: \`covers/cover_bundle_1000x1000.png\`
- Thumbnails: \`covers/thumb_01_anchor_charts_1000x1000.png\`, \`covers/thumb_02_glossary_qr_1000x1000.png\`

**Description (Copy & Paste):**

Save hours of prep while giving English learners, classroom students, and families crystal-clear visual math support! This **28-page US Letter PDF bundle** covers **21 Common Core-aligned math units across Grades 3, 4, and 5** (compatible with major Grades 3–5 math curricula) and pairs printable anchor charts and vocabulary cards with **scannable QR codes** to 27 free, zero-data interactive studios on elementarymath.org.

### Included in This 28-Page Bundle
- **Master 5 Color-Coded Math Roles Poster (EN / ES)**
- **5 Full-Page Bilingual Strategy Anchor Charts** (Equal Groups & Split Arrays, Area Model & Standard Algorithm with Carries, Box Division with Fractional Remainders, Equivalent & Unlike Fractions, Decimal Place Value ×10/÷10 & Prism Volume) — each with English & Español steps, family discussion questions, and a live Step-Through Demo QR code
- **Grades 3, 4 & 5 Unit Roadmaps & 27-Studio QR Directories**
- **Complete 70-Term Bilingual English ↔ Spanish Math Glossary** (with grade badges, role colors, concrete examples & QR links)
- **3 Multi-Unit Spiral Review Packets + Full Teacher Answer Keys** (Grades 3, 4 & 5 — 6 problems each with graph work boxes, CCSS tags, and coaching hints)
- **Photocopy-Ready Bilingual Family Take-Home Letter (English & Español)**

More Bilingual Math Packs from Elementary Math Studio:
- FREE 4-Page Bilingual Math Sampler (\$0.00): https://www.teacherspayteachers.com/Product/FREE-Grades-3-5-Bilingual-Math-Anchor-Chart-Roles-Poster-Spiral-Sampler-18950071
- 5th Grade Box Division & Fractional Remainders (EN/ES, \$5.00): https://www.teacherspayteachers.com/Product/5th-Grade-Box-Division-Fractional-Remainders-Bilingual-ENES-5NBTB6-18952567
- 5th Grade Geometry Task Cards — Coordinate Plane, 8 Cards (\$3.50): https://www.teacherspayteachers.com/Product/Geometry-Task-Cards-5th-Grade-18954825
- 4th Grade Multiply Fractions by Whole Numbers Task Cards — 16 Cards (\$3.50): https://www.teacherspayteachers.com/Product/4th-Grade-Multiply-Fractions-by-Whole-Numbers-Task-Cards-16-Cards-4NFB4-18953410
- 3rd Grade Fractions on a Number Line Task Cards — 16 Cards + Key (\$3.50): https://www.teacherspayteachers.com/Product/3rd-Grade-Fractions-on-a-Number-Line-Task-Cards-16-Cards-Key-3NFA2-18950738

### Important Notes
- **Privacy-First:** Every QR code opens a 100% free, ad-free, login-free web studio with zero student data collection.
- **License:** Single-classroom license for one teacher. Independent educator-created companion; not affiliated with, sponsored by, or endorsed by any curriculum publisher, NGA Center, or CCSSO.
- **CCSS Attribution:** © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.
`,
  };
}

function findHeadlessBrowser(): string {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('Could not locate a local Edge or Chrome binary for headless PDF/PNG rendering.');
}

export function buildSchoolFlyerHtml(): string {
  const flyerContent = `<div style="display:flex;flex-direction:column;gap:8px;flex:1 1 auto;min-height:0;">
    <header style="display:flex;align-items:center;justify-content:space-between;gap:14px;padding-bottom:8px;border-bottom:2.5px solid #0f766e;">
      <div style="display:flex;flex-direction:column;gap:3px;min-width:0;">
        <div class="badge-row">
          <span class="brand-mark" style="padding:4px 11px;font-size:7.6pt;">Elementary Math Studio</span>
          <span class="pill pill-amber-soft" style="font-size:7.4pt;padding:3px 9px;">New Year’s Gift · Free for Grades 3–5</span>
        </div>
        <h1 style="margin:3px 0 0;font-size:23pt;font-weight:900;line-height:1.05;letter-spacing:-0.025em;color:#0f172a;">Elementary Math (Grades 3–5)</h1>
        <p style="margin:1px 0 0;font-size:9.8pt;font-weight:700;color:#334155;line-height:1.25;">Interactive Visual Math Studios, 5-Minute Smartboard Warm-Ups &amp; Locked Exit Tickets</p>
        <div class="badge-row" style="margin-top:3px;">
          <span class="pill pill-g3">Grade 3 · 8 Studios</span>
          <span class="pill pill-g4">Grade 4 · 7 Studios</span>
          <span class="pill pill-g5">Grade 5 · 12 Studios</span>
          <span class="pill pill-teal-soft">English + Español</span>
        </div>
      </div>
      <div class="qr-chip" style="flex-direction:column;align-items:center;padding:6px 9px;gap:2px;border:2px solid #0f766e;">
        ${renderQrSvg(toFullUrl('/'), 82)}
        <span style="font-size:7.4pt;font-weight:900;color:#0f172a;white-space:nowrap;">Scan to Try Live</span>
        <span style="font-size:6.8pt;font-weight:800;color:#0f766e;white-space:nowrap;">elementarymath.org</span>
        <span style="font-size:6.1pt;font-weight:700;color:#64748b;white-space:nowrap;">Zero Logins · Free</span>
      </div>
    </header>

    <div class="two-col" style="gap:10px;align-items:stretch;">
      <div class="card accent-slate" style="display:flex;flex-direction:column;gap:6px;padding:10px 12px;">
        <div>
          <p class="section-label" style="color:#0f766e;font-size:7.8pt;">4-Step Teacher Quick-Start · Zero Prep</p>
          <p style="margin:0;font-size:7.5pt;color:#475569;">Everything launches straight from your browser — ready for the first day back from break.</p>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;font-size:8pt;line-height:1.3;color:#1e293b;">
          <div style="display:flex;gap:7px;align-items:flex-start;">
            <span class="problem-num" style="flex-shrink:0;margin-top:1px;background:#b45309;width:18px;height:18px;font-size:8pt;">1</span>
            <div><strong>Open on Any Device:</strong> Works instantly on Chromebooks, iPads, phones, and Smartboards at <strong>elementarymath.org</strong> — no installs or passwords.</div>
          </div>
          <div style="display:flex;gap:7px;align-items:flex-start;">
            <span class="problem-num" style="flex-shrink:0;margin-top:1px;background:#4f46e5;width:18px;height:18px;font-size:8pt;">2</span>
            <div><strong>5-Minute Bell-to-Bell Warm-Ups:</strong> Launch Notice &amp; Wonder, WODB, Find the Error, and Mental Math with a <em>Hide/Reveal Answer</em> curtain, fresh problem batches, and a silent timer.</div>
          </div>
          <div style="display:flex;gap:7px;align-items:flex-start;">
            <span class="problem-num" style="flex-shrink:0;margin-top:1px;background:#0f766e;width:18px;height:18px;font-size:8pt;">3</span>
            <div><strong>27 Interactive Visual Studios:</strong> Every unit shares the same 4-mode rhythm (<strong>Explore → Demo → Guided → Sprint</strong>) plus <em>Class Display</em> zoom, Focus-Mode <em>Scratch Pad</em>, and <em>EN / ES Glossary + Read Aloud</em>.</div>
          </div>
          <div style="display:flex;gap:7px;align-items:flex-start;">
            <span class="problem-num" style="flex-shrink:0;margin-top:1px;background:#0f172a;width:18px;height:18px;font-size:8pt;">4</span>
            <div><strong>Locked Exit Tickets &amp; Spiral Reviews:</strong> Display a Smartboard QR code or student link with teacher answers locked away — plus printable worksheets and mixed-unit review packets.</div>
          </div>
        </div>
      </div>

      <div class="card role-emerald" style="display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-width:2px;">
        <div>
          <p class="section-label" style="color:#065f46;font-size:7.8pt;">School IT &amp; Principal Privacy Guarantee</p>
          <p style="margin:0;font-size:7.5pt;color:#064e3b;">Built specifically so administrators and IT teams can approve it with zero friction.</p>
        </div>
        <ul class="step-list" style="color:#064e3b;font-size:7.95pt;line-height:1.32;padding-left:15px;display:flex;flex-direction:column;gap:4px;">
          <li><strong>Zero Student Accounts or PII:</strong> Never asks for student names, emails, passwords, or class rosters.</li>
          <li><strong>Zero Storage, Cookies, or Ads:</strong> No cookies, no localStorage, no IndexedDB, no analytics, no third-party trackers, and zero ads.</li>
          <li><strong>School-Filter Friendly:</strong> Zero external CDNs, fonts, or embeds; all visual manipulatives and sounds run locally inside <strong>elementarymath.org</strong>.</li>
          <li><strong>Optional Stateless PDF &amp; Story Service:</strong> Uses first-party <strong>api.elementarymath.org</strong> with zero student data retained.</li>
          <li><strong>FERPA &amp; COPPA Aligned by Design:</strong> Session stats live strictly in temporary memory and clear automatically when the tab closes.</li>
        </ul>
        <div style="margin-top:auto;background:rgba(255,255,255,0.9);border:1.5px solid #10b981;border-radius:8px;padding:6px 9px;font-size:7.2pt;color:#065f46;font-weight:700;">
          Full technical CSP / SHA-384 SRI security brief: click <strong>“For Schools &amp; IT”</strong> on the home page at elementarymath.org.
        </div>
      </div>
    </div>

    <div class="card" style="padding:8px 12px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
        <span class="section-label" style="color:#0f766e;margin:0;font-size:7.2pt;">One Consistent Visual System · 5 Color-Coded Math Roles</span>
        <span style="font-size:7pt;font-weight:800;color:#64748b;">Same colors across Grades 3, 4 &amp; 5</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(5, 1fr);gap:6px;text-align:center;">
        <div class="role-slate" style="border-radius:8px;padding:5px 4px;"><strong style="display:block;font-size:7.8pt;">Whole / Dividend</strong><span style="font-size:6.6pt;">Entero · Base value</span></div>
        <div class="role-amber" style="border-radius:8px;padding:5px 4px;"><strong style="display:block;font-size:7.8pt;">Divisor / Tenths</strong><span style="font-size:6.6pt;">Key parameter</span></div>
        <div class="role-emerald" style="border-radius:8px;padding:5px 4px;"><strong style="display:block;font-size:7.8pt;">Quotient / Answer</strong><span style="font-size:6.6pt;">Hundredths · Verified</span></div>
        <div class="role-rose" style="border-radius:8px;padding:5px 4px;"><strong style="display:block;font-size:7.8pt;">Product / Subtract</strong><span style="font-size:6.6pt;">Thousandths · Chunk</span></div>
        <div class="role-indigo" style="border-radius:8px;padding:5px 4px;"><strong style="display:block;font-size:7.8pt;">Carry / r/d / 0s</strong><span style="font-size:6.6pt;">Remainder · Midpoint</span></div>
      </div>
    </div>

    <div class="sand-card" style="padding:8px 12px;display:flex;flex-direction:column;gap:6px;">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span class="section-label" style="color:#0f172a;margin:0;font-size:7.2pt;">Direct Quick-Launch QR Codes · Scan From Any Phone, Tablet, or Chromebook</span>
        <span style="font-size:6.8pt;font-weight:700;color:#475569;">Bookmark your grade hub!</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4, 1fr);gap:8px;">
        <div class="card" style="padding:6px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:3px;">
          ${renderQrSvg(toFullUrl('/grade-3'), 68)}
          <span class="pill pill-g3" style="font-size:7pt;padding:2px 8px;">Grade 3 Hub</span>
          <span style="font-size:6.3pt;font-weight:700;color:#475569;">#/grade-3 · 8 Studios</span>
        </div>
        <div class="card" style="padding:6px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:3px;">
          ${renderQrSvg(toFullUrl('/grade-4'), 68)}
          <span class="pill pill-g4" style="font-size:7pt;padding:2px 8px;">Grade 4 Hub</span>
          <span style="font-size:6.3pt;font-weight:700;color:#475569;">#/grade-4 · 7 Studios</span>
        </div>
        <div class="card" style="padding:6px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:3px;">
          ${renderQrSvg(toFullUrl('/grade-5'), 68)}
          <span class="pill pill-g5" style="font-size:7pt;padding:2px 8px;">Grade 5 Hub</span>
          <span style="font-size:6.3pt;font-weight:700;color:#475569;">#/grade-5 · 12 Studios</span>
        </div>
        <div class="card" style="padding:6px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:3px;">
          ${renderQrSvg(toFullUrl('/warm-up'), 68)}
          <span class="pill" style="background:#0f172a;color:#5eead4;font-size:7pt;padding:2px 8px;">5-Min Warm-Ups</span>
          <span style="font-size:6.3pt;font-weight:700;color:#475569;">#/warm-up · All Grades</span>
        </div>
      </div>
    </div>

    <div class="card" style="padding:8px 12px;background:#0f172a;color:#ffffff;border-color:#0f172a;display:flex;align-items:center;justify-content:space-between;gap:12px;">
      <div>
        <strong style="font-size:9.2pt;color:#5eead4;display:block;">Built for Everyday Elementary Classrooms</strong>
        <span style="font-size:7.4pt;color:#e2e8f0;">Try a 5-minute warm-up your first week back — share ideas or feedback anytime so we can keep improving it for our students!</span>
      </div>
      <span style="background:#14b8a6;color:#0f172a;font-weight:900;font-size:7.6pt;padding:5px 11px;border-radius:999px;white-space:nowrap;flex-shrink:0;">100% Free Forever</span>
    </div>

    <p style="font-size:6.2pt;color:#64748b;margin:0;text-align:center;line-height:1.25;">
      Independent educator-created classroom resource; aligned to Common Core State Standards and not affiliated with, sponsored by, or endorsed by any curriculum publisher, NGA Center, or CCSSO.<br/>
      Common Core State Standards: © Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.
    </p>
  </div>`;

  return wrapPdfDocument('Elementary Math Studio - New Years Gift School Flyer', [
    renderPage(flyerContent, 1, 1, {
      footerLeft: 'Elementary Math Studio · elementarymath.org · 100% Free, Ad-Free & Zero-Data for Schools',
    }),
  ]);
}

export function buildSchoolGiftEmail(): string {
  return `Subject: Happy New Year! Free, Ad-Free Visual Math Tool for Grades 3–5 (Zero Logins)

Hi everyone,

Happy New Year! Over winter break, I built a free classroom resource to share with our Grades 3–5 team as a small New Year's gift:

https://elementarymath.org/

What it is:
- 27 interactive visual math studios covering Grades 3, 4, and 5 (Explore, Step-Through Demo, Guided Practice, and Sprint modes)
- 5-minute bell-to-bell Smartboard Warm-Ups with a Hide/Reveal Answer curtain and silent timer
- Locked student Exit Tickets (QR code or link) where answers stay hidden from students
- Focus-Mode Scratch Pad, Class Display projector zoom, and built-in English / Spanish Glossary + Read Aloud
- Instant printable worksheets and multi-unit spiral review packets

Why it's easy for IT and safe for students:
- 100% free and completely ad-free
- Zero student accounts, logins, names, emails, or cookies
- Zero analytics or tracking — everything runs cleanly inside school filters
- Click "For Schools & IT" on the home page for the full technical privacy summary (I've also attached a 1-page printable quick-start flyer with QR codes for easy bookmarking!)

Please try a 5-minute warm-up or one of your current unit's demos whenever it fits your schedule, and let me know if there's any visual or feature that would help your students even more this semester.

Warmly,
[Your Name]
`;
}

export function buildTptBannerHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Elementary Math Studio - TpT Banner</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      width: 1200px;
      height: 320px;
      margin: 0;
      padding: 0;
      overflow: hidden;
      font-family: ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      font-variant-numeric: tabular-nums;
      background-color: #faf7f2;
      background-image: radial-gradient(#dfd7cb 1.8px, transparent 1.8px);
      background-size: 22px 22px;
      color: #0f172a;
    }
    .banner {
      position: relative;
      width: 1200px;
      height: 320px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 26px 40px 22px 255px;
      gap: 24px;
    }
    .top-stripe {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 10px;
      background: linear-gradient(90deg, #b45309 0%, #4f46e5 50%, #0f766e 100%);
    }
    .left-accent {
      position: absolute;
      left: 0;
      top: 10px;
      bottom: 0;
      width: 220px;
      background: rgba(15, 118, 110, 0.06);
      border-right: 2px dashed #dfd7cb;
    }
    .copy {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
      z-index: 2;
    }
    .pills {
      display: flex;
      flex-wrap: nowrap;
      align-items: center;
      gap: 7px;
    }
    .p {
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 800;
      white-space: nowrap;
    }
    .p-g3 { background: #b45309; color: #ffffff; }
    .p-g4 { background: #4f46e5; color: #ffffff; }
    .p-g5 { background: #0f766e; color: #ffffff; }
    .p-es { background: #ccfbf1; color: #0f766e; border: 1.5px solid #99f6e4; }
    .p-ccss { background: #eef2f6; color: #334155; border: 1.5px solid #cbd5e1; }
    h1 {
      margin: 0;
      font-size: 48px;
      font-weight: 900;
      letter-spacing: -0.025em;
      line-height: 1.04;
      color: #0f172a;
      white-space: nowrap;
    }
    h1 span { color: #0f766e; }
    .sub {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      color: #334155;
      white-space: nowrap;
    }
    .roles {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 2px;
    }
    .rc {
      padding: 5px 11px;
      border-radius: 9px;
      font-size: 12px;
      font-weight: 800;
      border: 1.5px solid transparent;
      white-space: nowrap;
    }
    .rc-s { background: #eef2f6; border-color: #cbd5e1; color: #1e293b; }
    .rc-a { background: #fef3c7; border-color: #f59e0b; color: #92400e; }
    .rc-e { background: #d1fae5; border-color: #10b981; color: #065f46; }
    .rc-r { background: #ffe4e6; border-color: #fb7185; color: #9f1239; }
    .rc-i { background: #e0e7ff; border-color: #6366f1; color: #3730a3; }
    .mini-card {
      width: 240px;
      flex-shrink: 0;
      background: #ffffff;
      border: 2.5px solid #dfd7cb;
      border-radius: 18px;
      padding: 14px;
      box-shadow: 0 12px 24px rgba(15, 23, 42, 0.1);
      display: flex;
      flex-direction: column;
      gap: 8px;
      z-index: 2;
    }
    .mini-head {
      font-size: 11px;
      font-weight: 900;
      color: #0f766e;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      text-align: center;
    }
    .array-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 4px;
    }
    .tile {
      height: 22px;
      border-radius: 5px;
      border: 1.5px solid #f59e0b;
      background: #fef3c7;
    }
    .tile-e {
      border-color: #10b981;
      background: #d1fae5;
    }
    .mini-foot {
      background: #0f172a;
      color: #5eead4;
      border-radius: 9px;
      padding: 6px 8px;
      font-size: 13px;
      font-weight: 900;
      text-align: center;
      white-space: nowrap;
    }
    .bottom-line {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 6px;
      background: #0f766e;
    }
  </style>
</head>
<body>
  <div class="banner">
    <div class="top-stripe"></div>
    <div class="left-accent"></div>
    <div class="copy">
      <div class="pills">
        <span class="p p-g3">Grade 3</span>
        <span class="p p-g4">Grade 4</span>
        <span class="p p-g5">Grade 5</span>
        <span class="p p-es">English + Español</span>
        <span class="p p-ccss">CCSS Aligned</span>
      </div>
      <h1>Elementary <span>Math Studio</span></h1>
      <p class="sub">Color-Coded Anchor Charts · Bilingual Glossaries · Spiral Reviews</p>
      <div class="roles">
        <span class="rc rc-s">Whole</span>
        <span class="rc rc-a">Divisor</span>
        <span class="rc rc-e">Answer</span>
        <span class="rc rc-r">Product</span>
        <span class="rc rc-i">Carry / r/d</span>
      </div>
    </div>
    <div class="mini-card">
      <div class="mini-head">Visual Math Notebook</div>
      <div class="array-grid">
        <div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile tile-e"></div>
        <div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile tile-e"></div>
        <div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile tile-e"></div>
        <div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile"></div><div class="tile tile-e"></div>
      </div>
      <div class="mini-foot">(4 × 5) + (4 × 1) = 24</div>
    </div>
    <div class="bottom-line"></div>
  </div>
</body>
</html>`;
}

export function buildTptAvatarHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Elementary Math Studio - TpT Avatar</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      width: 600px;
      height: 600px;
      margin: 0;
      padding: 0;
      overflow: hidden;
      font-family: ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      background: #0f766e;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .outer {
      width: 600px;
      height: 600px;
      background: radial-gradient(circle at 30% 25%, #14b8a6 0%, #0f766e 60%, #115e59 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 22px;
    }
    .notebook {
      width: 340px;
      height: 340px;
      background-color: #faf7f2;
      background-image: radial-gradient(#dfd7cb 2px, transparent 2px);
      background-size: 20px 20px;
      border-radius: 56px;
      padding: 26px;
      box-shadow: 0 22px 44px rgba(15, 23, 42, 0.28);
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 16px;
    }
    .q {
      border-radius: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 86px;
      font-weight: 900;
      line-height: 1;
      border: 4px solid transparent;
    }
    .q-plus { background: #eef2f6; border-color: #cbd5e1; color: #1e293b; }
    .q-minus { background: #ffe4e6; border-color: #fb7185; color: #9f1239; }
    .q-times { background: #fef3c7; border-color: #f59e0b; color: #92400e; }
    .q-div { background: #d1fae5; border-color: #10b981; color: #065f46; }
    .badge {
      background: #0f172a;
      color: #5eead4;
      font-size: 38px;
      font-weight: 900;
      letter-spacing: 0.04em;
      padding: 8px 34px;
      border-radius: 999px;
      box-shadow: 0 10px 24px rgba(15, 23, 42, 0.24);
    }
  </style>
</head>
<body>
  <div class="outer">
    <div class="notebook">
      <div class="q q-plus">+</div>
      <div class="q q-minus">−</div>
      <div class="q q-times">×</div>
      <div class="q q-div">÷</div>
    </div>
    <div class="badge">G3–5</div>
  </div>
</body>
</html>`;
}

function renderWithHeadlessBrowser(
  browserPath: string,
  htmlContent: string,
  outPath: string,
  mode: 'pdf' | 'png',
  width = 1000,
  height = 1000
): void {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'emath-store-kit-'));
  const htmlPath = path.join(tmpDir, 'render.html');
  const userDataDir = path.join(tmpDir, 'profile');
  fs.mkdirSync(userDataDir, { recursive: true });
  fs.writeFileSync(htmlPath, htmlContent, 'utf8');

  const fileUrl = pathToFileURL(htmlPath).href;
  const commonFlags = [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    `--user-data-dir=${userDataDir}`,
  ];

  const args =
    mode === 'pdf'
      ? [...commonFlags, '--no-pdf-header-footer', `--print-to-pdf=${outPath}`, fileUrl]
      : [
          ...commonFlags,
          '--force-device-scale-factor=1',
          `--window-size=${width},${height}`,
          '--hide-scrollbars',
          `--screenshot=${outPath}`,
          fileUrl,
        ];

  try {
    execFileSync(browserPath, args, { stdio: 'pipe', timeout: 60_000 });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function readPngDimensions(pngPath: string): { width: number; height: number } {
  const buf = fs.readFileSync(pngPath);
  const sig = buf.subarray(0, 8);
  const expected = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!sig.equals(expected)) {
    throw new Error(`Invalid PNG header in ${pngPath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

export function buildUploadChecklist(): string {
  return `ELEMENTARY MATH STUDIO — ASAP UPLOAD CHECKLIST
==============================================

1. GUMROAD (Day 1 — $0 upfront, Merchant of Record handles global tax)
   [ ] Sign up at https://gumroad.com/ as "Elementary Math Studio" & connect payout
   [ ] Upload SKU 0 (Free $0):
       - File: store-kit/out/01_ElementaryMath_Free_Sampler_Grades_3-5.pdf
       - Cover: store-kit/out/covers/cover_free_sampler_1000x1000.png
       - Copy: store-kit/out/listings/gumroad_free_sampler.md
   [ ] Upload SKU 1 ($19):
       - File: store-kit/out/02_ElementaryMath_Grades_3-5_Bilingual_Companion_Bundle.pdf
       - Preview Images: covers/cover_bundle_1000x1000.png, thumb_01_anchor_charts_1000x1000.png, thumb_02_glossary_qr_1000x1000.png
       - Copy: store-kit/out/listings/gumroad_paid_bundle.md
   [ ] Download SKU 0 yourself and scan 1 QR code with your phone to verify live link!

2. TEACHERS PAY TEACHERS — BASIC SELLER (Week 1 — $29 one-time, NON-EXCLUSIVE)
   [ ] Choose BASIC Seller ($29 one-time) — DO NOT choose Exclusive Seller!
   [ ] Upload #1 (MUST be FREE):
       - File: store-kit/out/01_ElementaryMath_Free_Sampler_Grades_3-5.pdf
       - Cover: store-kit/out/covers/cover_free_sampler_1000x1000.png
       - Copy: store-kit/out/listings/tpt_free_sampler.md
   [ ] Upload #2 (Paid $19):
       - File: store-kit/out/02_ElementaryMath_Grades_3-5_Bilingual_Companion_Bundle.pdf
       - Preview Slot: store-kit/out/03_ElementaryMath_Bundle_Preview_Watermarked.pdf
       - Cover + Thumbs: covers/cover_bundle_1000x1000.png, thumb_01_anchor_charts_1000x1000.png, thumb_02_glossary_qr_1000x1000.png
       - Copy: store-kit/out/listings/tpt_paid_bundle.md

3. SCHOOL GIFT SEPARATION CHECK
   [ ] Keep elementarymath.org 100% free of store links or donation banners during January school rollout!
`;
}

export function runBuild(): void {
  const browserPath = findHeadlessBrowser();
  fs.mkdirSync(COVERS_DIR, { recursive: true });
  fs.mkdirSync(LISTINGS_DIR, { recursive: true });

  console.log(`Using headless browser: ${browserPath}`);

  const pdfJobs = [
    {
      name: '01_ElementaryMath_Free_Sampler_Grades_3-5.pdf',
      html: buildFreeSamplerHtml(),
    },
    {
      name: '02_ElementaryMath_Grades_3-5_Bilingual_Companion_Bundle.pdf',
      html: buildFullBundleHtml(),
    },
    {
      name: '03_ElementaryMath_Bundle_Preview_Watermarked.pdf',
      html: buildPreviewHtml(),
    },
    {
      name: '04_New_Years_Gift_School_Flyer_1pg.pdf',
      html: buildSchoolFlyerHtml(),
    },
  ];

  for (const job of pdfJobs) {
    const outPath = path.join(OUT_DIR, job.name);
    renderWithHeadlessBrowser(browserPath, job.html, outPath, 'pdf');
    const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
    console.log(`PDF ready: ${job.name} (${sizeKb} KB)`);
  }

  const imageJobs: { name: string; html: string; width: number; height: number }[] = [
    { name: 'cover_bundle_1000x1000.png', html: buildCoverHtml('bundle'), width: 1000, height: 1000 },
    { name: 'cover_free_sampler_1000x1000.png', html: buildCoverHtml('sampler'), width: 1000, height: 1000 },
    { name: 'thumb_01_anchor_charts_1000x1000.png', html: buildCoverHtml('thumb-anchors'), width: 1000, height: 1000 },
    { name: 'thumb_02_glossary_qr_1000x1000.png', html: buildCoverHtml('thumb-glossary'), width: 1000, height: 1000 },
    { name: 'tpt_banner_1200x320.png', html: buildTptBannerHtml(), width: 1200, height: 320 },
    { name: 'tpt_avatar_600x600.png', html: buildTptAvatarHtml(), width: 600, height: 600 },
    { name: 'pin_01_box_division_1000x1500.png', html: buildPinterestPinHtml('box-division'), width: 1000, height: 1500 },
    { name: 'pin_02_five_roles_1000x1500.png', html: buildPinterestPinHtml('five-roles'), width: 1000, height: 1500 },
    { name: 'pin_03_area_model_1000x1500.png', html: buildPinterestPinHtml('area-model'), width: 1000, height: 1500 },
    { name: 'pin_04_bilingual_glossary_1000x1500.png', html: buildPinterestPinHtml('bilingual-glossary'), width: 1000, height: 1500 },
    { name: 'pin_05_unlike_fractions_1000x1500.png', html: buildPinterestPinHtml('unlike-fractions'), width: 1000, height: 1500 },
    { name: 'pin_06_decimals_volume_1000x1500.png', html: buildPinterestPinHtml('decimals-volume'), width: 1000, height: 1500 },
    { name: 'pin_07_sku2_box_division_pack_1000x1500.png', html: buildPinterestPinHtml('sku2-box-division-pack'), width: 1000, height: 1500 },
    { name: 'pin_08_sku3_g3_fractions_line_1000x1500.png', html: buildPinterestPinHtml('sku3-g3-fractions-line'), width: 1000, height: 1500 },
    { name: 'pin_09_sku4_g4_multiply_fractions_1000x1500.png', html: buildPinterestPinHtml('sku4-g4-multiply-fractions'), width: 1000, height: 1500 },
    { name: 'pin_10_sku5_g5_geometry_coords_1000x1500.png', html: buildPinterestPinHtml('sku5-g5-geometry-coords'), width: 1000, height: 1500 },
    { name: 'cover_sku4_g4_multiply_fractions_1000x1000.png', html: buildSku4CoverHtml(), width: 1000, height: 1000 },
  ];

  for (const job of imageJobs) {
    const outPath = path.join(COVERS_DIR, job.name);
    renderWithHeadlessBrowser(browserPath, job.html, outPath, 'png', job.width, job.height);
    const dims = readPngDimensions(outPath);
    const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
    if (dims.width !== job.width || dims.height !== job.height) {
      throw new Error(
        `Expected ${job.width}x${job.height} PNG for ${job.name}, got ${dims.width}x${dims.height}`
      );
    }
    console.log(`PNG ready: covers/${job.name} (${dims.width}x${dims.height}, ${sizeKb} KB)`);
  }

  const listings = buildStoreListingFiles();
  for (const [filename, content] of Object.entries(listings)) {
    fs.writeFileSync(path.join(LISTINGS_DIR, filename), content, 'utf8');
  }
  fs.writeFileSync(path.join(OUT_DIR, 'UPLOAD_CHECKLIST.txt'), buildUploadChecklist(), 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'NEW_YEARS_STAFF_EMAIL.txt'), buildSchoolGiftEmail(), 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'PINTEREST_SUNDAY_QUEUE.md'), buildPinterestSundayQueue(), 'utf8');
  const pinStatePath = path.join(OUT_DIR, 'pinterest_automation_state.json');
  if (!fs.existsSync(pinStatePath)) {
    fs.writeFileSync(pinStatePath, JSON.stringify(buildInitialPinterestState(), null, 2), 'utf8');
  }
  console.log(
    `Listings ready: ${Object.keys(listings).length} files + UPLOAD_CHECKLIST.txt + NEW_YEARS_STAFF_EMAIL.txt + PINTEREST_SUNDAY_QUEUE.md`
  );
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  runBuild();
}
