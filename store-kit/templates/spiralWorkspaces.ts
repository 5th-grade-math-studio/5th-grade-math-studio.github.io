export type SpiralWorkspaceGrade = 'g3' | 'g4' | 'g5' | 'sampler';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderPrismVolumeWorkspace(l: number, w: number, h: number): string {
  // Compact 3D prism SVG with subtle layer lines + Base (l x w) x Height structured workspace
  const maxLayers = Math.min(Math.max(h, 2), 6);
  const boxX = 32;
  const boxY = 23;
  const boxW = 82;
  const boxH = 54;
  const dx = 22;
  const dy = 14;

  const layerLines: string[] = [];
  for (let i = 1; i < maxLayers; i++) {
    const y = boxY + (boxH * i) / maxLayers;
    const sy = y - dy;
    layerLines.push(
      `<line x1="${boxX}" y1="${y.toFixed(1)}" x2="${boxX + boxW}" y2="${y.toFixed(1)}" stroke="#065F46" stroke-width="1" stroke-opacity="0.45"/>`,
      `<line x1="${boxX + boxW}" y1="${y.toFixed(1)}" x2="${boxX + boxW + dx}" y2="${sy.toFixed(1)}" stroke="#3730A3" stroke-width="1" stroke-opacity="0.45"/>`
    );
  }

  return `<div class="ws-wrap vol-workspace">
    <svg class="ws-svg ws-svg-prism" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 172 96" aria-label="Rectangular prism ${l} by ${w} by ${h}">
      <polygon points="${boxX},${boxY} ${boxX + dx},${boxY - dy} ${boxX + boxW + dx},${boxY - dy} ${boxX + boxW},${boxY}" fill="#FEF3C7" stroke="#92400E" stroke-width="1.6"/>
      <polygon points="${boxX + boxW},${boxY} ${boxX + boxW + dx},${boxY - dy} ${boxX + boxW + dx},${boxY + boxH - dy} ${boxX + boxW},${boxY + boxH}" fill="#E0E7FF" stroke="#3730A3" stroke-width="1.6"/>
      <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" fill="#D1FAE5" stroke="#065F46" stroke-width="1.8"/>
      ${layerLines.join('')}
      <text x="${boxX + boxW / 2}" y="${boxY + boxH + 14}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#065F46">l = ${l}</text>
      <text x="${boxX + boxW + dx + 5}" y="${boxY + boxH / 2 - 4}" text-anchor="start" font-size="10" font-weight="900" fill="#3730A3">w = ${w}</text>
      <text x="${boxX - 5}" y="${boxY + boxH / 2 + 4}" text-anchor="end" font-size="10" font-weight="900" fill="#0F172A">h = ${h}</text>
    </svg>
    <div class="vol-eq-col">
      <div class="vol-eq-title">Base Layer × Height</div>
      <div class="vol-eq-row">
        <span class="vol-chip role-slate">Base (l × w)</span>
        <span class="vol-blank"></span>
        <span>×</span>
        <span class="vol-blank"></span>
        <span>=</span>
        <span class="vol-blank"></span>
      </div>
      <div class="vol-eq-row">
        <span class="vol-chip role-emerald">Volume (B × h)</span>
        <span class="vol-blank"></span>
        <span>×</span>
        <span class="vol-blank"></span>
        <span>=</span>
        <span class="vol-blank"></span>
      </div>
    </div>
  </div>`;
}

function renderBoxDivisionWorkspace(dividend: number, divisor: number): string {
  const digits = String(dividend).split('');
  const boxesHtml = digits
    .map((digit, idx) => {
      const hasCarryArrow = idx < digits.length - 1;
      return `<div class="box-div-col">
        <div class="box-div-q" aria-label="Quotient digit ${idx + 1}"></div>
        <div class="box-div-cell">
          <div class="box-div-top">
            <span class="box-div-carry"></span>
            <span class="box-div-digit">${escapeHtml(digit)}</span>
          </div>
          <div class="box-div-sub">−</div>
          <div class="box-div-rem"></div>
        </div>
        ${hasCarryArrow ? '<span class="box-div-arrow" aria-hidden="true">↗</span>' : ''}
      </div>`;
    })
    .join('');

  return `<div class="ws-wrap box-div-frame">
    <div class="box-div-divisor">
      <span class="box-div-div-lbl">DIV</span>
      <span class="box-div-div-num">${divisor}</span>
    </div>
    <div class="box-div-boxes" data-boxes="${digits.length}">
      ${boxesHtml}
    </div>
  </div>`;
}

function renderFractionCompareWorkspace(
  numA: number,
  denA: number,
  numB: number,
  denB: number,
  showCommonStrip: boolean,
  commonPrompt = 'Partition or compare to 1/2'
): string {
  const barW = 230;
  const x0 = 52;

  const drawBar = (y: number, num: number, den: number, fill: string, stroke: string, label: string) => {
    const segW = barW / den;
    const rects: string[] = [];
    for (let i = 0; i < den; i++) {
      const x = x0 + i * segW;
      const isShaded = i < num;
      rects.push(
        `<rect x="${x.toFixed(1)}" y="${y}" width="${segW.toFixed(1)}" height="22" fill="${isShaded ? fill : '#FFFFFF'}" stroke="${stroke}" stroke-width="1.3"/>`
      );
    }
    return `<text x="${x0 - 6}" y="${y + 15}" text-anchor="end" font-size="11" font-weight="900" fill="#1E293B">${escapeHtml(label)}</text>
      ${rects.join('')}`;
  };

  const height = showCommonStrip ? 96 : 68;
  const commonRow = showCommonStrip
    ? `<text x="${x0 - 6}" y="82" text-anchor="end" font-size="9.5" font-weight="800" fill="#0F766E">LCD</text>
       <rect x="${x0}" y="68" width="${barW}" height="20" rx="3" fill="#FAF7F2" stroke="#6366F1" stroke-width="1.3" stroke-dasharray="4 3"/>
       <text x="${x0 + barW / 2}" y="81" text-anchor="middle" font-size="8.5" font-weight="700" fill="#475569">${escapeHtml(commonPrompt)}</text>`
    : '';

  return `<div class="ws-wrap">
    <svg class="ws-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 ${height}">
      ${drawBar(8, numA, denA, '#FEF3C7', '#D97706', `${numA}/${denA}`)}
      ${drawBar(38, numB, denB, '#E0E7FF', '#4F46E5', `${numB}/${denB}`)}
      ${commonRow}
    </svg>
  </div>`;
}

function renderUnknownFactorWorkspace(promptText: string): string {
  // Matches "6 × ? = 18" or "? × 5 = 20"
  const leftKnown = promptText.match(/(\d+)\s*[×x*]\s*\?\s*=\s*(\d+)/i);
  const rightKnown = promptText.match(/\?\s*[×x*]\s*(\d+)\s*=\s*(\d+)/i);
  const known = leftKnown ? Number(leftKnown[1]) : rightKnown ? Number(rightKnown[1]) : 5;
  const total = leftKnown ? Number(leftKnown[2]) : rightKnown ? Number(rightKnown[2]) : 20;
  const isLeftKnown = Boolean(leftKnown);

  const labelTop = isLeftKnown ? `${known} equal groups × ? each = ${total}` : `? equal groups × ${known} each = ${total}`;
  const totalW = 248;
  const gap = 4;
  let boxes = '';
  if (isLeftKnown) {
    const boxCount = Math.min(known, 8);
    const cellW = (totalW - gap * (boxCount - 1)) / boxCount;
    boxes = Array.from({ length: boxCount }, (_, i) => {
      const x = 16 + i * (cellW + gap);
      return `<rect x="${x.toFixed(1)}" y="30" width="${cellW.toFixed(1)}" height="24" rx="4" fill="#FEF3C7" stroke="#D97706" stroke-width="1.4"/>
      <text x="${(x + cellW / 2).toFixed(1)}" y="46" text-anchor="middle" font-size="11" font-weight="900" fill="#92400E">?</text>`;
    }).join('');
  } else {
    // Open-ended tape diagram so students cannot count boxes to spoil the unknown factor
    boxes = `<rect x="16" y="30" width="52" height="24" rx="4" fill="#FEF3C7" stroke="#D97706" stroke-width="1.4"/>
      <text x="42" y="46" text-anchor="middle" font-size="11" font-weight="900" fill="#92400E">${known}</text>
      <rect x="74" y="30" width="132" height="24" rx="4" fill="#FAF7F2" stroke="#6366F1" stroke-width="1.4" stroke-dasharray="4 3"/>
      <text x="140" y="46" text-anchor="middle" font-size="10" font-weight="800" fill="#3730A3">··· ? groups ···</text>
      <rect x="212" y="30" width="52" height="24" rx="4" fill="#FEF3C7" stroke="#D97706" stroke-width="1.4"/>
      <text x="238" y="46" text-anchor="middle" font-size="11" font-weight="900" fill="#92400E">${known}</text>`;
  }

  return `<div class="ws-wrap ws-unknown-factor">
    <svg class="ws-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 62">
      <line x1="16" y1="18" x2="264" y2="18" stroke="#1E293B" stroke-width="1.5"/>
      <line x1="16" y1="13" x2="16" y2="23" stroke="#1E293B" stroke-width="1.5"/>
      <line x1="264" y1="13" x2="264" y2="23" stroke="#1E293B" stroke-width="1.5"/>
      <rect x="92" y="7" width="96" height="17" rx="4" fill="#EEF2F6" stroke="#94A3B8" stroke-width="1"/>
      <text x="140" y="19" text-anchor="middle" font-size="9.5" font-weight="900" fill="#0F172A">Total = ${total}</text>
      ${boxes}
    </svg>
    <div class="ws-fact-row">
      <span>${escapeHtml(labelTop)}</span>
      <span>${total} ÷ ${known} = ___</span>
    </div>
  </div>`;
}

function renderPictureGraphWorkspace(): string {
  const rows = [
    { label: 'Zoo', count: 3, fill: '#CBD5E1', stroke: '#475569' },
    { label: 'Museum', count: 1, fill: '#CBD5E1', stroke: '#475569' },
    { label: 'Farm', count: 8, fill: '#FEF3C7', stroke: '#D97706' },
    { label: 'Park', count: 5, fill: '#E0E7FF', stroke: '#4F46E5' },
  ];

  const rowSvg = rows
    .map((r, idx) => {
      const y = 10 + idx * 17;
      const dots = Array.from({ length: r.count }, (_, c) => {
        const cx = 68 + c * 21;
        return `<circle cx="${cx}" cy="${y + 6}" r="5.5" fill="${r.fill}" stroke="${r.stroke}" stroke-width="1.3"/>`;
      }).join('');
      return `<text x="54" y="${y + 9.5}" text-anchor="end" font-size="9.5" font-weight="800" fill="#1E293B">${r.label}</text>
        <line x1="58" y1="${y + 13}" x2="236" y2="${y + 13}" stroke="#E2E8F0" stroke-width="1"/>
        ${dots}`;
    })
    .join('');

  return `<div class="ws-wrap ws-pic-graph">
    <svg class="ws-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 296 82">
      <rect x="2" y="2" width="292" height="78" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>
      ${rowSvg}
      <rect x="238" y="8" width="50" height="36" rx="5" fill="#FAF7F2" stroke="#DFD7CB" stroke-width="1.2"/>
      <text x="263" y="20" text-anchor="middle" font-size="8" font-weight="900" fill="#0F766E">KEY</text>
      <circle cx="250" cy="33" r="4.5" fill="#FEF3C7" stroke="#D97706" stroke-width="1.2"/>
      <text x="260" y="36" font-size="8.5" font-weight="900" fill="#1E293B">= 2</text>
      <text x="263" y="60" text-anchor="middle" font-size="7.5" font-weight="700" fill="#475569">Farm: ___</text>
      <text x="263" y="72" text-anchor="middle" font-size="7.5" font-weight="700" fill="#475569">Park: ___</text>
    </svg>
  </div>`;
}

function renderLShapeWorkspace(outerW: number, outerH: number, cutW: number, cutH: number): string {
  const cell = Math.min(10.5, 108 / Math.max(outerW, 1), 66 / Math.max(outerH, 1));
  const ox = 22;
  const oy = 14;
  const rects: string[] = [];
  for (let r = 0; r < outerH; r++) {
    for (let c = 0; c < outerW; c++) {
      const isCut = r < cutH && c >= outerW - cutW;
      rects.push(
        `<rect x="${(ox + c * cell).toFixed(1)}" y="${(oy + r * cell).toFixed(1)}" width="${cell}" height="${cell}" fill="${
          isCut ? '#FFE4E6' : '#EEF2F6'
        }" stroke="${isCut ? '#FB7185' : '#94A3B8'}" stroke-width="0.9" ${isCut ? 'stroke-dasharray="2 1.5"' : ''}/>`
      );
    }
  }
  const wPx = outerW * cell;
  const hPx = outerH * cell;
  return `<div class="ws-wrap ws-lshape">
    <svg class="ws-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 288 94">
      ${rects.join('')}
      <text x="${(ox + wPx / 2).toFixed(1)}" y="${(oy + hPx + 12).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#1E293B">${outerW} units</text>
      <text x="${ox - 6}" y="${(oy + hPx / 2 + 3).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="900" fill="#1E293B">${outerH}</text>
      <text x="${(ox + wPx - (cutW * cell) / 2).toFixed(1)}" y="${oy - 3}" text-anchor="middle" font-size="8.5" font-weight="900" fill="#9F1239">cut: ${cutW}×${cutH}</text>
      <rect x="136" y="13" width="144" height="68" rx="6" fill="#FAF7F2" stroke="#CBD5E1" stroke-width="1.2"/>
      <text x="145" y="29" font-size="8.5" font-weight="800" fill="#0F766E">OUTER − CUTOUT</text>
      <text x="145" y="47" font-size="9.5" font-weight="800" fill="#1E293B">${outerW} × ${outerH} = ______</text>
      <text x="145" y="64" font-size="9.5" font-weight="800" fill="#9F1239">− (${cutW} × ${cutH}) = ______</text>
    </svg>
  </div>`;
}

function renderNumberLineWorkspace(min: number, max: number, denom: number): string {
  const totalTicks = (max - min) * denom;
  const xStart = 22;
  const xEnd = 278;
  const span = xEnd - xStart;
  const yAxis = 44;

  const ticks: string[] = [];
  for (let i = 0; i <= totalTicks; i++) {
    const x = xStart + (span * i) / totalTicks;
    const isWhole = i % denom === 0;
    const tickTop = isWhole ? yAxis - 10 : yAxis - 6;
    const tickBot = isWhole ? yAxis + 10 : yAxis + 6;
    ticks.push(
      `<line x1="${x.toFixed(1)}" y1="${tickTop}" x2="${x.toFixed(1)}" y2="${tickBot}" stroke="${
        isWhole ? '#0F172A' : '#475569'
      }" stroke-width="${isWhole ? '2' : '1.3'}"/>`
    );
    if (isWhole) {
      const wholeVal = min + i / denom;
      ticks.push(
        `<text x="${x.toFixed(1)}" y="${yAxis + 24}" text-anchor="middle" font-size="11" font-weight="900" fill="#0F172A">${wholeVal}</text>`
      );
    }
  }

  return `<div class="ws-wrap">
    <svg class="ws-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 76">
      <text x="150" y="16" text-anchor="middle" font-size="9" font-weight="800" fill="#0F766E">Draw jumps of 1/${denom} starting at 0</text>
      <line x1="${xStart - 8}" y1="${yAxis}" x2="${xEnd + 8}" y2="${yAxis}" stroke="#0F172A" stroke-width="2"/>
      <polygon points="${xEnd + 11},${yAxis} ${xEnd + 4},${yAxis - 4} ${xEnd + 4},${yAxis + 4}" fill="#0F172A"/>
      ${ticks.join('')}
    </svg>
  </div>`;
}

function renderHundredthsGridWorkspace(mode: 'compare' | 'add'): string {
  const draw10x10 = (ox: number, oy: number, cell: number, shadedSquares: number, fill: string, label: string) => {
    const cells: string[] = [];
    for (let c = 0; c < 10; c++) {
      for (let r = 0; r < 10; r++) {
        const idx = c * 10 + r;
        const isShaded = idx < shadedSquares;
        cells.push(
          `<rect x="${ox + c * cell}" y="${oy + r * cell}" width="${cell}" height="${cell}" fill="${
            isShaded ? fill : '#FFFFFF'
          }" stroke="#94A3B8" stroke-width="0.6"/>`
        );
      }
    }
    return `<text x="${ox + 5 * cell}" y="${oy - 4}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#1E293B">${escapeHtml(label)}</text>
      ${cells.join('')}
      <rect x="${ox}" y="${oy}" width="${10 * cell}" height="${10 * cell}" fill="none" stroke="#334155" stroke-width="1.3"/>`;
  };

  if (mode === 'compare') {
    return `<div class="ws-wrap">
      <svg class="ws-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 86">
        ${draw10x10(28, 16, 6.4, 0, '#FEF3C7', '0.4 = ___ / 100')}
        <text x="140" y="54" text-anchor="middle" font-size="14" font-weight="900" fill="#475569">?</text>
        ${draw10x10(188, 16, 6.4, 0, '#E0E7FF', '0.38 = ___ / 100')}
      </svg>
    </div>`;
  }

  // Tenths + Hundredths addition grid (blank so student shades 6/10 + 8/100)
  return `<div class="ws-wrap ws-hundredths-add">
    <svg class="ws-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 84">
      ${draw10x10(16, 14, 6.5, 0, '#D1FAE5', 'Shade 6/10 + 8/100')}
      <rect x="98" y="14" width="172" height="65" rx="6" fill="#FAF7F2" stroke="#CBD5E1" stroke-width="1.2"/>
      <text x="108" y="33" font-size="9.5" font-weight="800" fill="#92400E">6/10 = ____ / 100</text>
      <text x="108" y="52" font-size="9.5" font-weight="800" fill="#3730A3">+ 8/100 = ____ / 100</text>
      <text x="108" y="70" font-size="9.5" font-weight="900" fill="#065F46">Decimal: 0.____</text>
    </svg>
  </div>`;
}

function renderMultiplesStripWorkspace(a: number, b: number): string {
  const row = (n: number, cls: string) => {
    const cells = Array.from({ length: 6 }, (_, i) =>
      i === 0 ? `<span class="skip-cell ${cls}">${n}</span>` : `<span class="skip-cell"></span>`
    ).join('');
    return `<div class="skip-row">
      <span class="skip-lbl">×${n}:</span>
      <div class="skip-cells">${cells}</div>
    </div>`;
  };

  return `<div class="ws-wrap skip-strip">
    <div class="skip-hdr">Skip-count and circle the first common multiple:</div>
    ${row(a, 'role-amber')}
    ${row(b, 'role-indigo')}
  </div>`;
}

function renderFactorGridWorkspace(area: number): string {
  const cols = 14;
  const rows = 5;
  const cell = 11;
  const cells: string[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push(
        `<rect x="${8 + c * cell}" y="${8 + r * cell}" width="${cell}" height="${cell}" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="0.8"/>`
      );
    }
  }
  return `<div class="ws-wrap ws-factor-grid">
    <svg class="ws-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 284 74">
      <rect x="8" y="8" width="${cols * cell}" height="${rows * cell}" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1.1"/>
      ${cells.join('')}
      <rect x="170" y="8" width="108" height="58" rx="6" fill="#FAF7F2" stroke="#CBD5E1" stroke-width="1.1"/>
      <text x="178" y="21" font-size="8" font-weight="900" fill="#0F766E">FACTOR PAIRS (${area})</text>
      <text x="178" y="34" font-size="8.5" font-weight="700" fill="#1E293B">___ × ___ = ${area}</text>
      <text x="178" y="47" font-size="8.5" font-weight="700" fill="#1E293B">___ × ___ = ${area}</text>
      <text x="178" y="60" font-size="8.5" font-weight="700" fill="#1E293B">___ × ___ = ${area}</text>
    </svg>
  </div>`;
}

function renderWholeTimesFractionBarsWorkspace(whole: number, num: number, den: number): string {
  // Segmented fraction bars showing `whole` equal unit-fraction copies (e.g. 5 copies of 1/4)
  const barsCount = Math.min(whole, 6);
  const segW = 42;
  const gap = 6;
  const startX = 12;
  const barTiles = Array.from({ length: barsCount }, (_, i) => {
    const x = startX + i * (segW + gap);
    return `<rect x="${x}" y="12" width="${segW}" height="24" rx="4" fill="#FEF3C7" stroke="#D97706" stroke-width="1.5"/>
      <text x="${x + segW / 2}" y="28" text-anchor="middle" font-size="10.5" font-weight="900" fill="#92400E">${num}/${den}</text>`;
  }).join('');

  // Below: two whole bars partitioned into `den` pieces so student can shade `whole * num` pieces
  const wholeW = 114;
  const partW = wholeW / den;
  const drawWholeBar = (ox: number, label: string) => {
    const segs = Array.from({ length: den }, (_, i) => {
      return `<rect x="${(ox + i * partW).toFixed(1)}" y="46" width="${partW.toFixed(1)}" height="18" fill="#FFFFFF" stroke="#6366F1" stroke-width="1.2"/>`;
    }).join('');
    return `${segs}<text x="${ox + wholeW / 2}" y="75" text-anchor="middle" font-size="8.5" font-weight="800" fill="#475569">${label}</text>`;
  };

  return `<div class="ws-wrap">
    <svg class="ws-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 80">
      ${barTiles}
      ${drawWholeBar(12, '1 whole')}
      ${drawWholeBar(140, '2 wholes')}
    </svg>
  </div>`;
}

function renderAreaModelMultiplicationWorkspace(a: number, b: number): string {
  const aTens = Math.floor(a / 10) * 10;
  const aOnes = a % 10;
  const bTens = Math.floor(b / 10) * 10;
  const bOnes = b % 10;

  return `<div class="ws-wrap area-model-wrap">
    <table class="area-model-tbl" aria-label="2 by 2 area model for ${a} times ${b}">
      <thead>
        <tr>
          <th></th>
          <th>${aTens}</th>
          <th>${aOnes}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th>${bTens}</th>
          <td></td>
          <td></td>
        </tr>
        <tr>
          <th>${bOnes}</th>
          <td></td>
          <td></td>
        </tr>
      </tbody>
    </table>
    <div class="std-algo-box">
      <div class="std-algo-top">&nbsp;&nbsp;${a}</div>
      <div class="std-algo-mid">× ${b}</div>
      <div class="std-algo-line"></div>
      <div class="std-algo-blank"></div>
      <div class="std-algo-blank">+</div>
      <div class="std-algo-line"></div>
    </div>
  </div>`;
}

export function renderSpiralWorkspaceHtml(
  grade: SpiralWorkspaceGrade,
  promptIndex: number,
  promptText: string
): string {
  const text = promptText.trim();

  // 1. Rectangular prism volume (Sampler #1 & #3, G5 #2 & #6)
  const prismMatch = text.match(/(\d+)\s+units\s+long,\s*(\d+)\s+units\s+wide,\s*and\s*(\d+)\s+units\s+tall/i);
  if (prismMatch) {
    return renderPrismVolumeWorkspace(Number(prismMatch[1]), Number(prismMatch[2]), Number(prismMatch[3]));
  }

  // 2. Box Division (Sampler #2 & #4, G4 #3, G5 #1)
  const divMatch = text.match(/Divide:\s*([\d,]+)\s*÷\s*(\d+)/i);
  if (divMatch) {
    const dividend = Number(divMatch[1].replaceAll(',', ''));
    const divisor = Number(divMatch[2]);
    return renderBoxDivisionWorkspace(dividend, divisor);
  }

  // 3. Fraction comparison (G3 #1 "3/4 ___ 1/4", G4 #4 "5/6 ___ 7/8")
  const fracCmpMatch = text.match(/Compare:\s*(\d+)\/(\d+)\s+___\s+(\d+)\/(\d+)/i);
  if (fracCmpMatch) {
    const n1 = Number(fracCmpMatch[1]);
    const d1 = Number(fracCmpMatch[2]);
    const n2 = Number(fracCmpMatch[3]);
    const d2 = Number(fracCmpMatch[4]);
    return renderFractionCompareWorkspace(n1, d1, n2, d2, d1 !== d2);
  }

  // 4. Unlike fraction addition/subtraction (G5 #4 "Solve: 5/6 − 1/2 = ?")
  const fracOpMatch = text.match(/Solve:\s*(\d+)\/(\d+)\s*[−+-]\s*(\d+)\/(\d+)/i);
  if (fracOpMatch) {
    return renderFractionCompareWorkspace(
      Number(fracOpMatch[1]),
      Number(fracOpMatch[2]),
      Number(fracOpMatch[3]),
      Number(fracOpMatch[4]),
      true,
      'Rewrite with common denominator (LCD = ___)'
    );
  }

  // 5. Whole × Fraction (G5 #3 "Multiply: 5 × 1/4")
  const wholeFracMatch = text.match(/Multiply:\s*(\d+)\s*[×x]\s*(\d+)\/(\d+)/i);
  if (wholeFracMatch) {
    return renderWholeTimesFractionBarsWorkspace(
      Number(wholeFracMatch[1]),
      Number(wholeFracMatch[2]),
      Number(wholeFracMatch[3])
    );
  }

  // 6. 2x2 Multiplication (G5 #5 "Multiply: 86 × 18 = ?")
  const mulMatch = text.match(/Multiply:\s*(\d+)\s*[×x]\s*(\d+)/i);
  if (mulMatch) {
    return renderAreaModelMultiplicationWorkspace(Number(mulMatch[1]), Number(mulMatch[2]));
  }

  // 7. Unknown-factor equations (G3 #2 & #6)
  if (/missing number/i.test(text) && /\?/.test(text)) {
    return renderUnknownFactorWorkspace(text);
  }

  // 8. Scaled picture graph (G3 #3)
  if (/picture graph/i.test(text) || /Field Trip Votes/i.test(text)) {
    return renderPictureGraphWorkspace();
  }

  // 9. L-shaped patio cutout (G3 #4)
  const lMatch = text.match(/(\d+)\s*[×x]\s*(\d+)\s+rectangle\s+with\s+a\s*(\d+)\s*[×x]\s*(\d+)\s+corner\s+cut\s+out/i);
  if (lMatch) {
    return renderLShapeWorkspace(Number(lMatch[1]), Number(lMatch[2]), Number(lMatch[3]), Number(lMatch[4]));
  }

  // 10. Fraction number line (G3 #5)
  const nlMatch = text.match(/number line from\s*(\d+)\s*to\s*(\d+)\s*is split into\s*(\d+)\s*equal parts/i);
  if (nlMatch) {
    return renderNumberLineWorkspace(Number(nlMatch[1]), Number(nlMatch[2]), Number(nlMatch[3]));
  }

  // 11. Decimal comparison 10x10 grids (G4 #1 "Compare: 0.4 ___ 0.38")
  if (/Compare:\s*\d+\.\d+\s+___\s+\d+\.\d+/i.test(text)) {
    return renderHundredthsGridWorkspace('compare');
  }

  // 12. Tenths + Hundredths addition grid (G4 #5 "Add: 6/10 + 8/100")
  if (/(\d+)\/10\s*\+\s*(\d+)\/100/i.test(text)) {
    return renderHundredthsGridWorkspace('add');
  }

  // 13. Common multiples skip-count strip (G4 #2 "LCM of 4 and 6")
  const lcmMatch = text.match(/\(LCM\)\s*of\s*(\d+)\s*and\s*(\d+)/i);
  if (lcmMatch) {
    return renderMultiplesStripWorkspace(Number(lcmMatch[1]), Number(lcmMatch[2]));
  }

  // 14. Factor pairs rectangle grid (G4 #6 "area of 28")
  const factorMatch = text.match(/factor pairs.*area of\s*(\d+)/i);
  if (factorMatch) {
    return renderFactorGridWorkspace(Number(factorMatch[1]));
  }

  // Fallback structured workspace (should never be hit by seeded G3/G4/G5/Sampler items)
  return `<div class="ws-wrap ws-fallback" data-grade="${grade}" data-idx="${promptIndex}">
    <span class="ws-fallback-label">Structured Thinking Grid</span>
  </div>`;
}
