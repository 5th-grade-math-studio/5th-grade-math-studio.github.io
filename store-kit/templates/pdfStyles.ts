export const PDF_BASE_CSS = `
  @page {
    size: letter;
    margin: 0.42in 0.45in;
  }

  * {
    box-sizing: border-box;
  }

  html,
  body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #1e293b;
    font-family: ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    font-variant-numeric: tabular-nums;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    font-size: 10pt;
    line-height: 1.38;
  }

  .page {
    position: relative;
    width: 100%;
    height: 10.08in;
    max-height: 10.08in;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    break-after: page;
    page-break-after: always;
    background-color: #faf7f2;
    background-image: radial-gradient(#e5ded2 1.1px, transparent 1.1px);
    background-size: 18px 18px;
    border: 1.5px solid #dfd7cb;
    border-radius: 14px;
    padding: 18px 20px 14px;
  }

  .page:last-child {
    break-after: auto;
    page-break-after: auto;
  }

  .page-white {
    background-color: #ffffff;
    background-image: none;
  }

  .page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding-bottom: 8px;
    margin-bottom: 10px;
    border-bottom: 2px solid #dfd7cb;
  }

  .page-header-left {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .eyebrow {
    font-size: 7.5pt;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #0f766e;
  }

  .page-title {
    margin: 0;
    font-size: 16pt;
    font-weight: 900;
    color: #0f172a;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }

  .page-subtitle {
    margin: 1px 0 0;
    font-size: 9pt;
    font-weight: 600;
    color: #475569;
  }

  .page-body {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 0;
  }

  .page-footer {
    margin-top: auto;
    padding-top: 7px;
    border-top: 1px solid #dfd7cb;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 7.5pt;
    font-weight: 600;
    color: #64748b;
  }

  .card {
    background: #ffffff;
    border: 1.5px solid #dfd7cb;
    border-radius: 12px;
    padding: 12px 14px;
  }

  .sand-card {
    background: #f5f1ea;
    border: 1.5px solid #dfd7cb;
    border-radius: 12px;
    padding: 10px 12px;
  }

  /* Five Color-Coded Math Roles */
  .role-slate {
    background: #eef2f6;
    border: 1.5px solid #cbd5e1;
    color: #1e293b;
  }
  .role-amber {
    background: #fef3c7;
    border: 1.5px solid #f59e0b;
    color: #92400e;
  }
  .role-emerald {
    background: #d1fae5;
    border: 1.5px solid #10b981;
    color: #065f46;
  }
  .role-rose {
    background: #ffe4e6;
    border: 1.5px solid #fb7185;
    color: #9f1239;
  }
  .role-indigo {
    background: #e0e7ff;
    border: 1.5px solid #6366f1;
    color: #3730a3;
  }

  /* Border-left accent versions for glossary & list cards */
  .accent-slate { border-left: 5px solid #475569; }
  .accent-amber { border-left: 5px solid #f59e0b; }
  .accent-emerald { border-left: 5px solid #10b981; }
  .accent-rose { border-left: 5px solid #fb7185; }
  .accent-indigo { border-left: 5px solid #6366f1; }

  /* Grade accent pills */
  .pill {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 7.5pt;
    font-weight: 800;
    letter-spacing: 0.02em;
    white-space: nowrap;
  }
  .pill-g3 { background: #b45309; color: #ffffff; }
  .pill-g4 { background: #4f46e5; color: #ffffff; }
  .pill-g5 { background: #0f766e; color: #ffffff; }
  .pill-teal-soft { background: #ccfbf1; color: #0f766e; border: 1px solid #99f6e4; }
  .pill-slate-soft { background: #eef2f6; color: #334155; border: 1px solid #cbd5e1; }
  .pill-amber-soft { background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; }

  .badge-row {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: center;
  }

  .qr-chip {
    display: flex;
    align-items: center;
    gap: 8px;
    background: #ffffff;
    border: 1.5px solid #dfd7cb;
    border-radius: 10px;
    padding: 6px 8px;
    flex-shrink: 0;
  }

  .qr-chip-meta {
    display: flex;
    flex-direction: column;
    gap: 1px;
    font-size: 7.2pt;
    line-height: 1.25;
  }

  .qr-chip-title {
    font-weight: 800;
    color: #0f172a;
    font-size: 7.6pt;
    white-space: nowrap;
  }

  .qr-chip-url {
    color: #0f766e;
    font-weight: 700;
    white-space: nowrap;
  }

  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .three-col {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }

  .diagram-box {
    background: #ffffff;
    border: 1.5px solid #dfd7cb;
    border-radius: 12px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }

  .diagram-box svg {
    width: 100%;
    height: auto;
    display: block;
  }

  /* Cover page hero */
  .cover-hero {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    padding: 16px;
  }

  .cover-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .brand-mark {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: #0f766e;
    color: #ffffff;
    padding: 7px 14px;
    border-radius: 999px;
    font-size: 9pt;
    font-weight: 800;
    letter-spacing: 0.02em;
  }

  .cover-title {
    margin: 14px 0 8px;
    font-size: 31pt;
    font-weight: 900;
    line-height: 1.07;
    color: #0f172a;
    letter-spacing: -0.025em;
  }

  .cover-sub {
    margin: 0;
    font-size: 13pt;
    font-weight: 600;
    color: #334155;
    line-height: 1.35;
  }

  .cover-feature-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-top: 12px;
  }

  .cover-feature-card {
    background: #ffffff;
    border: 1.5px solid #dfd7cb;
    border-radius: 12px;
    padding: 10px 12px;
  }

  .cover-feature-card strong {
    display: block;
    font-size: 10pt;
    color: #0f172a;
    margin-bottom: 2px;
  }

  .cover-feature-card span {
    font-size: 8.4pt;
    color: #475569;
  }

  /* Glossary cards */
  .glossary-grid {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .glossary-card {
    background: #ffffff;
    border: 1.5px solid #dfd7cb;
    border-radius: 10px;
    padding: 7px 10px;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 10px;
    align-items: center;
  }

  .glossary-terms {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 2px;
  }

  .glossary-en {
    font-size: 10.2pt;
    font-weight: 900;
    color: #0f172a;
  }

  .glossary-es {
    font-size: 9.6pt;
    font-weight: 800;
    color: #0f766e;
  }

  .glossary-def {
    font-size: 8pt;
    color: #334155;
    line-height: 1.28;
    margin: 1px 0;
  }

  .glossary-def strong {
    color: #0f172a;
  }

  .glossary-ex {
    display: inline-block;
    margin-top: 3px;
    padding: 1px 6px;
    border-radius: 6px;
    background: #f5f1ea;
    border: 1px solid #dfd7cb;
    font-size: 7.5pt;
    font-weight: 700;
    color: #1e293b;
  }

  /* Unit Roadmap cards */
  .roadmap-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .unit-card {
    background: #ffffff;
    border: 1.5px solid #dfd7cb;
    border-radius: 10px;
    padding: 6px 9px;
  }

  .unit-card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 3px;
  }

  .unit-card-title {
    font-size: 9.2pt;
    font-weight: 900;
    color: #0f172a;
  }

  .studio-mini-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 5px;
  }

  .studio-mini-grid.single-studio {
    grid-template-columns: 1fr;
  }

  .studio-mini {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 7px;
    background: #f5f1ea;
    border: 1px solid #dfd7cb;
    border-radius: 8px;
    padding: 3px 5px 3px 8px;
  }

  .studio-mini-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .studio-mini-name {
    font-size: 8.2pt;
    font-weight: 800;
    color: #0f172a;
  }

  .studio-mini-std {
    font-size: 7pt;
    font-weight: 700;
    color: #475569;
  }

  /* Spiral Review Worksheets */
  .student-meta {
    display: grid;
    grid-template-columns: 2fr 1fr 1fr;
    gap: 10px;
    background: #ffffff;
    border: 1.5px solid #dfd7cb;
    border-radius: 10px;
    padding: 7px 10px;
    font-size: 8.6pt;
    font-weight: 700;
    color: #334155;
  }

  .student-meta-line {
    border-bottom: 1.5px solid #94a3b8;
    min-height: 15px;
    margin-top: 2px;
  }

  .problem-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    flex: 1 1 auto;
  }

  .problem-card {
    background: #ffffff;
    border: 1.5px solid #cbd5e1;
    border-radius: 10px;
    padding: 7px 9px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-height: 0;
  }

  .problem-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .problem-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 19px;
    height: 19px;
    border-radius: 999px;
    font-size: 8.2pt;
    font-weight: 900;
    color: #ffffff;
    background: #0f766e;
    flex-shrink: 0;
  }

  .problem-prompt {
    font-size: 8.2pt;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.26;
    margin: 1px 0;
  }

  .problem-choices {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 1px;
  }

  .choice-pill {
    font-size: 7.2pt;
    font-weight: 700;
    background: #f5f1ea;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 1px 6px;
    color: #1e293b;
  }

  /* Structured Spiral Workspaces */
  .ws-wrap {
    flex: 1 1 auto;
    margin-top: 2px;
    border: 1.2px solid #dfd7cb;
    border-radius: 8px;
    background: #faf7f2;
    padding: 5px 7px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 78px;
    max-height: 112px;
    overflow: hidden;
  }

  .ws-svg {
    width: 100%;
    height: auto;
    max-height: 96px;
    display: block;
  }

  .ws-svg-prism {
    width: 152px;
    flex-shrink: 0;
    max-height: 92px;
  }

  .vol-workspace {
    flex-direction: row;
    justify-content: space-between;
    gap: 8px;
    padding: 4px 7px;
  }

  .vol-eq-col {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
  }

  .vol-eq-title {
    font-size: 6.8pt;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #0f766e;
  }

  .vol-eq-row {
    display: flex;
    align-items: center;
    gap: 3px;
    font-size: 7.5pt;
    font-weight: 800;
    color: #334155;
  }

  .vol-chip {
    font-size: 6.4pt;
    font-weight: 800;
    border-radius: 5px;
    padding: 2px 5px;
    white-space: nowrap;
  }

  .vol-blank {
    display: inline-block;
    min-width: 20px;
    flex: 1 1 20px;
    height: 15px;
    background: #ffffff;
    border: 1px dashed #94a3b8;
    border-radius: 4px;
  }

  /* Box Division Frame */
  .box-div-frame {
    flex-direction: row;
    align-items: center;
    justify-content: flex-start;
    gap: 7px;
    padding: 5px 8px;
  }

  .box-div-divisor {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 36px;
    height: 44px;
    border-radius: 7px;
    background: #fef3c7;
    border: 1.5px solid #f59e0b;
    color: #92400e;
    flex-shrink: 0;
  }

  .box-div-div-lbl {
    font-size: 5.5pt;
    font-weight: 900;
    letter-spacing: 0.06em;
  }

  .box-div-div-num {
    font-size: 12pt;
    font-weight: 900;
    line-height: 1.05;
  }

  .box-div-boxes {
    display: flex;
    align-items: stretch;
    gap: 5px;
    flex: 1 1 auto;
  }

  .box-div-col {
    position: relative;
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .box-div-q {
    height: 18px;
    background: #d1fae5;
    border: 1.3px solid #10b981;
    border-radius: 5px;
  }

  .box-div-cell {
    background: #ffffff;
    border: 1.3px solid #cbd5e1;
    border-radius: 6px;
    padding: 2px 5px 3px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-height: 54px;
  }

  .box-div-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10.5pt;
    font-weight: 900;
    color: #1e293b;
  }

  .box-div-carry {
    display: inline-block;
    width: 14px;
    height: 12px;
    border-bottom: 1px dashed #6366f1;
    background: #eef2ff;
    border-radius: 2px;
  }

  .box-div-sub {
    font-size: 8pt;
    font-weight: 800;
    color: #9f1239;
    border-bottom: 1.3px solid #9f1239;
    line-height: 1.25;
  }

  .box-div-rem {
    height: 13px;
  }

  .box-div-arrow {
    position: absolute;
    right: -6px;
    bottom: 10px;
    font-size: 8pt;
    font-weight: 900;
    color: #6366f1;
    z-index: 2;
    background: #faf7f2;
    line-height: 1;
  }

  /* Unknown Factor */
  .ws-unknown-factor {
    gap: 2px;
    padding: 4px 6px;
  }

  .ws-fact-row {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 7pt;
    font-weight: 800;
    color: #334155;
    padding: 0 4px;
  }

  /* Multiples Skip Strip */
  .skip-strip {
    align-items: stretch;
    justify-content: center;
    gap: 4px;
    padding: 5px 8px;
  }

  .skip-hdr {
    font-size: 6.9pt;
    font-weight: 800;
    color: #0f766e;
  }

  .skip-row {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .skip-lbl {
    width: 24px;
    font-size: 7.5pt;
    font-weight: 900;
    color: #1e293b;
    flex-shrink: 0;
  }

  .skip-cells {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 3px;
    flex: 1 1 auto;
  }

  .skip-cell {
    height: 20px;
    background: #ffffff;
    border: 1.2px solid #cbd5e1;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 8pt;
    font-weight: 900;
  }

  /* 2x2 Area Model + Standard Algorithm */
  .area-model-wrap {
    flex-direction: row;
    justify-content: space-between;
    gap: 10px;
    padding: 5px 8px;
  }

  .area-model-tbl {
    border-collapse: collapse;
    font-size: 7.8pt;
    font-weight: 900;
    flex: 1 1 auto;
  }

  .area-model-tbl th {
    padding: 2px 5px;
    color: #0f766e;
    font-size: 7.6pt;
    text-align: center;
  }

  .area-model-tbl td {
    width: 68px;
    height: 26px;
    background: #ffffff;
    border: 1.3px solid #94a3b8;
  }

  .std-algo-box {
    width: 72px;
    background: #ffffff;
    border: 1.2px solid #cbd5e1;
    border-radius: 6px;
    padding: 3px 7px;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    font-size: 8.5pt;
    font-weight: 900;
    color: #1e293b;
    line-height: 1.15;
    flex-shrink: 0;
  }

  .std-algo-line {
    width: 100%;
    border-bottom: 1.5px solid #0f172a;
    margin: 2px 0;
  }

  .std-algo-blank {
    width: 100%;
    height: 14px;
    font-size: 7.5pt;
    color: #9f1239;
    text-align: left;
    border-bottom: 1px dashed #cbd5e1;
  }

  .ws-fallback {
    border-style: dashed;
    background-image: linear-gradient(to right, #eef2f6 1px, transparent 1px),
      linear-gradient(to bottom, #eef2f6 1px, transparent 1px);
    background-size: 14px 14px;
  }

  .ws-fallback-label {
    font-size: 6.5pt;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #64748b;
    background: rgba(255, 255, 255, 0.85);
    padding: 0 4px;
    border-radius: 3px;
  }

  .answer-line {
    font-size: 7.8pt;
    font-weight: 800;
    color: #334155;
    padding-top: 3px;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .answer-blank {
    flex: 1;
    border-bottom: 1.5px solid #475569;
    height: 12px;
  }

  .key-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 8.1pt;
    background: #ffffff;
    border-radius: 10px;
    overflow: hidden;
    border: 1.5px solid #dfd7cb;
  }

  .key-table th {
    background: #0f766e;
    color: #ffffff;
    text-align: left;
    padding: 6px 8px;
    font-weight: 800;
    font-size: 7.8pt;
  }

  .key-table td {
    padding: 6px 8px;
    border-top: 1px solid #e2e8f0;
    vertical-align: top;
    color: #1e293b;
  }

  .key-table tr:nth-child(even) td {
    background: #faf7f2;
  }

  .toc-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 8.7pt;
  }

  .toc-table td {
    padding: 5px 6px;
    border-bottom: 1px dashed #cbd5e1;
  }

  .toc-table td.toc-pg {
    text-align: right;
    font-weight: 900;
    color: #0f766e;
    white-space: nowrap;
  }

  /* Family Letter */
  .letter-box {
    background: #ffffff;
    border: 1.5px solid #dfd7cb;
    border-radius: 12px;
    padding: 11px 14px;
    font-size: 8.55pt;
    line-height: 1.42;
    color: #1e293b;
  }

  .letter-box h3 {
    margin: 0 0 6px;
    font-size: 11pt;
    color: #0f766e;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .letter-box p {
    margin: 0 0 6px;
  }

  .letter-box ul {
    margin: 4px 0 6px;
    padding-left: 18px;
  }

  .letter-box li {
    margin-bottom: 2px;
  }

  /* Watermark overlay (Preview PDF only) */
  .watermark-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-around;
    z-index: 50;
  }

  .watermark-stamp {
    transform: rotate(-28deg);
    font-size: 28pt;
    font-weight: 900;
    letter-spacing: 0.14em;
    color: rgba(159, 18, 57, 0.14);
    border: 3px dashed rgba(159, 18, 57, 0.16);
    padding: 6px 24px;
    border-radius: 12px;
    white-space: nowrap;
  }

  .step-list {
    margin: 0;
    padding-left: 16px;
    font-size: 8.3pt;
    line-height: 1.38;
    color: #1e293b;
  }

  .step-list li {
    margin-bottom: 3px;
  }

  .section-label {
    font-size: 7.4pt;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin: 0 0 4px;
  }
`;

export const COVER_BASE_CSS = `
  * {
    box-sizing: border-box;
  }

  html,
  body {
    width: 1000px;
    height: 1000px;
    margin: 0;
    padding: 0;
    overflow: hidden;
    font-family: ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    font-variant-numeric: tabular-nums;
    background-color: #faf7f2;
    background-image: radial-gradient(#dfd7cb 2px, transparent 2px);
    background-size: 28px 28px;
    color: #0f172a;
  }

  .canvas {
    position: relative;
    width: 1000px;
    height: 1000px;
    padding: 46px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .ribbon {
    position: absolute;
    top: 34px;
    right: -82px;
    transform: rotate(38deg);
    background: #be123c;
    color: #ffffff;
    font-size: 21px;
    font-weight: 900;
    letter-spacing: 0.1em;
    padding: 10px 96px;
    box-shadow: 0 8px 18px rgba(15, 23, 42, 0.22);
    z-index: 20;
  }

  .top-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .brand-pill {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    background: #0f766e;
    color: #ffffff;
    font-size: 21px;
    font-weight: 800;
    padding: 10px 22px;
    border-radius: 999px;
  }

  .grade-pills {
    display: flex;
    gap: 10px;
  }

  .gp {
    padding: 9px 18px;
    border-radius: 999px;
    color: #ffffff;
    font-size: 20px;
    font-weight: 900;
  }
  .gp-3 { background: #b45309; }
  .gp-4 { background: #4f46e5; }
  .gp-5 { background: #0f766e; }

  .hero-title {
    margin: 18px 0 8px;
    font-size: 62px;
    font-weight: 900;
    line-height: 1.03;
    letter-spacing: -0.03em;
    color: #0f172a;
  }

  .hero-title span {
    color: #0f766e;
  }

  .hero-sub {
    margin: 0;
    font-size: 26px;
    font-weight: 700;
    color: #334155;
    line-height: 1.28;
  }

  .mockup-stage {
    position: relative;
    flex: 1 1 auto;
    margin: 22px 0 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 20px;
  }

  .sheet-card {
    background: #ffffff;
    border: 3px solid #dfd7cb;
    border-radius: 22px;
    padding: 20px;
    box-shadow: 0 16px 32px rgba(15, 23, 42, 0.12);
  }

  .bottom-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    background: #0f172a;
    color: #ffffff;
    border-radius: 22px;
    padding: 18px 26px;
  }

  .bottom-stat {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .bottom-stat strong {
    font-size: 30px;
    font-weight: 900;
    color: #5eead4;
    line-height: 1.05;
  }

  .bottom-stat span {
    font-size: 15px;
    font-weight: 700;
    color: #e2e8f0;
  }

  .role-chip-row {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 8px;
  }

  .role-mini {
    border-radius: 12px;
    padding: 10px 6px;
    text-align: center;
    font-size: 15px;
    font-weight: 800;
    border: 2px solid transparent;
  }
  .rm-slate { background: #eef2f6; border-color: #cbd5e1; color: #1e293b; }
  .rm-amber { background: #fef3c7; border-color: #f59e0b; color: #92400e; }
  .rm-emerald { background: #d1fae5; border-color: #10b981; color: #065f46; }
  .rm-rose { background: #ffe4e6; border-color: #fb7185; color: #9f1239; }
  .rm-indigo { background: #e0e7ff; border-color: #6366f1; color: #3730a3; }
`;
