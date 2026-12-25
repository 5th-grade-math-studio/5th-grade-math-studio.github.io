# K–5 Question-to-Diagram Mismatch Audit Inventory & Fix Implementation Plan

**Status:** Ready-to-Execute Plan (Zero existing diagram/question behavior modified yet)  
**Source Audit:** `reports/diagram-mismatch-report.json` & `reports/diagram-mismatch-report.md`  
**Audit Generator:** `node scripts/auditDiagramMismatches.ts` (`src/math/diagramAudit/`, `server/scripts/auditPdfWorkspaces.ts`)

---

## 1. Executive Summary & Audit Coverage

The deterministic audit swept all **8 printable/PDF question-diagram surfaces** across **Grades K–5** (`13,318` total evaluated problem-diagram instances), identifying **`2,243` total finding instances** collapsing into **`1,328` unique findings** and **25 distinct root-cause defects** across **all 6 grade levels (Kindergarten–Grade 5) and the Server Cloud PDF Renderer**.

| Surface | Checked | Findings | Unique Prompts | Critical | Major | Categories |
|---|---:|---:|---:|---:|---:|---|
| `unit-worksheet` | 3,792 | 72 | 68 | 60 | 12 | `wrong-model: 24`, `missing-operand: 36`, `pdf-parity-mismatch: 12` |
| `exit-ticket` | 5,760 | 1,302 | 822 | 958 | 344 | `blank-fallback: 389`, `wrong-model: 462`, `missing-operand: 228`, `value-mismatch: 37`, `pdf-parity-mismatch: 186` |
| `review-packet` | 576 | 130 | 93 | 102 | 28 | `blank-fallback: 39`, `wrong-model: 43`, `missing-operand: 25`, `value-mismatch: 4`, `pdf-parity-mismatch: 19` |
| `word-problem-studio` | 2,880 | 666 | 270 | 490 | 176 | `blank-fallback: 212`, `wrong-model: 236`, `missing-operand: 102`, `value-mismatch: 22`, `pdf-parity-mismatch: 94` |
| `store-kit-pdf` | 28 | 0 | 0 | 0 | 0 | Clean (all 28 seeded `.problem-card` items match) |
| `store-kit-anchor` | 6 | 0 | 0 | 0 | 0 | Clean (all 5 `STRATEGY_ANCHOR_CHARTS` + SKU4 cover match) |
| `store-kit-manifest` | 168 | 40 | 40 | 30 | 10 | `missing-operand: 7`, `wrong-model: 14`, `blank-fallback: 12`, `value-mismatch: 1`, `pdf-parity-mismatch: 6` |
| `server-pdf` | 108 | 33 | 27 | 0 | 33 | `pdf-parity-mismatch: 20`, `blank-fallback: 13` |
| **Total** | **13,318** | **2,243** | **1,328** | **1,640** | **603** | |

### Screenshot Reference Case Discrimination (R2)
- **Mismatch Case 1 (Flagged `blank-fallback`, `wrong-model`):**  
  `"How many straight sides does a triangle (turned 45°) have?"` (`K.G.B.4`, `gk-unit-3`) → `deriveGkUnit3` falls through to `number-bond(whole=?, partA=?, partB=?, unknown=whole)`.
- **Mismatch Case 2 (Flagged `blank-fallback`, `wrong-model`):**  
  `"Which number is FEWER (less) between 1 apple and 3 pears?"` (`K.CC.C.7`, `gk-unit-2`) → `deriveGkUnit2` falls through to `open-number-line(0..10, start=0, jumps=[], hideEnd=true)` with `Landing: ______`.
- **Matched Baseline (0 Findings — Clean Pass):**  
  `"Maya shakes and spills 10 counters: 1 land amber and the rest land rose. Complete 10 = 1 + ?"` (`K.OA.A.3`, `gk-unit-5`) → `deriveGkUnit5` returns `number-bond(whole=10, partA=1, partB=null, unknown='partB')`.

---

## 2. Complete Inventory of All Identified Mismatches (Grouped by Grade & Root Cause)

Every single cluster across `25` distinct code root causes (`unit-worksheet`, `exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`, and `server-pdf`) from `reports/diagram-mismatch-report.json` is cataloged below. `store-kit-pdf` and `store-kit-anchor` had **0 findings** across all evaluated seeds.

### 2.1 Kindergarten (9 Root Causes)

| ID | Standard / Unit | Category & Severity | Instances (Surfaces) | Sample Prompt & Actual vs. Expected | Exact Root Cause (`file` · `function` · lines) |
|---|---|---|---|---|---|
| **RC-K1** | `K.G.B.4` (`gk-unit-3`, `gk-mixed`) | `blank-fallback`, `wrong-model` (Critical) | 121 `blank-fallback` / 82 `wrong-model` (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"How many straight sides does a triangle (turned 45°) have?"* / *"How many corners does a circle (turned upside down) have?"*<br>**Actual:** `number-bond(whole=?, A=?, B=?, unknown=whole)`<br>**Expected:** Non-spoiling 2D shape outline (or unlabeled polygon silhouette/prompt without leaking side count) | `src/math/printWorkspace/gradeK.ts` · `deriveGkUnit3` (lines 102–133): lacks a branch for `"How many (straight sides|corners) does a ..."` and hits the unconditional fallback returning blank `number-bond`. |
| **RC-K2** | `K.G.A.2` (`gk-unit-3`, `gk-mixed`) | `wrong-model` (Critical) | 72 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"Which flat shape is a large blue closed flat shape with 3 straight sides and 3 corners?"*<br>**Actual:** `ten-frame(size=5, A=3, B=0, hide=true)` (or `A=0` for circle)<br>**Expected:** Geometry MCQ without a misleading counter frame (or multi-choice shape gallery `undefined` anti-spoiler, matching `1.G.A.1`, `2.G.A.1`, `3.G.A.1`) | `src/math/printWorkspace/gradeK.ts` · `deriveGkUnit3` (lines 118–125): maps `Which flat shape` side count into a `ten-frame` of counters instead of treating it as a geometry MCQ or shape-attribute card. |
| **RC-K3** | `K.G.A.1` (`gk-unit-3`, `gk-mixed`) | `blank-fallback`, `wrong-model` (Critical) | 45 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"Picture clue: 'Look higher up on the mat — the Sun sits over the Cloud.' Which position word tells..."*<br>**Actual:** `open-number-line(0..10, start=0, jumps=[], hide=true)`<br>**Expected:** Spatial position scene diagram showing subject & anchor in relative position (or clean scene cue card) | `src/math/printWorkspace/gradeK.ts` · `deriveGkUnit3` (lines 106–115): `/position word/i` explicitly returns an empty `0..10` `open-number-line`. |
| **RC-K4** | `K.G.B.6` (`gk-unit-3`, `gk-mixed`) | `blank-fallback`, `wrong-model` (Critical) | 28 `blank-fallback` / 17 `wrong-model` (`exit-ticket`, `review-packet`, `word-problem-studio`) | **Prompt:** *"Shape puzzle: You match squares edge-to-edge to build 1 Rectangle (...). How many smaller squares make this Rectangle?"*<br>**Actual:** `number-bond(whole=?, A=?, B=?, unknown=whole)`<br>**Expected:** 2D composite-shape outline / puzzle diagram (target outline without pre-counting solution pieces) | `src/math/printWorkspace/gradeK.ts` · `deriveGkUnit3` (lines 102–133): has no matcher for `Shape puzzle:`, falling through to blank `number-bond`. |
| **RC-K5** | `K.CC.C.7` (`gk-unit-2`, `gk-mixed`) | `blank-fallback`, `wrong-model` (Critical) | 77 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"Which number is FEWER (less) between 1 apple and 3 pears?"*<br>**Actual:** `open-number-line(0..10, start=0, jumps=[], hide=true)`<br>**Expected:** Dual comparison model (dual ten-frames/dot strips for `1` and `3` with `hideCount: true`, or dual-marker `0–10` comparison line) | `src/math/printWorkspace/gradeK.ts` · `deriveGkUnit2` (lines 66–100): does not match `"Which number is MORE (greater) / FEWER (less) between..."` and hits the empty `open-number-line` default return. |
| **RC-K6** | `K.CC.C.7` (`gk-unit-2`, `gk-mixed`, `unit-worksheet:gk-compare-numbers`) | `wrong-model` (Critical) | 169 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`, `unit-worksheet: 24`) | **Prompt:** *"Compare the two written numbers (apples vs. pears): 6 ___ 5"* / *"Compare the numbers 1 and 5. Write >, <, or =."*<br>**Actual:** `open-number-line(0..10, start=5, jumps=[1])` (renders an addition jump `+1` and `Landing: ____`)<br>**Expected:** Non-addition two-number comparison model (two marked points on `0–10` line or dual dot groups with `< = >` prompt circle) | `src/math/printWorkspace/gradeK.ts` · `deriveGkUnit2` (`symMatch`, lines 77–90) AND `src/units/gk-compare-numbers/worksheet.ts` · `buildGkCompareNumbersWorksheet` (lines 72–95): both encode `a ___ b` / `"Compare the numbers a and b"` as `start = min(a, b)` with addition arc `jumps: [abs(a - b)]`. |
| **RC-K7** | `K.CC.C.6` (`gk-unit-2`, `gk-mixed`) | `missing-operand` (Critical) | 76 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"Group A has 1 star and Group B has 1 moon. Does Group A have MORE, FEWER, or the SAME as Group B?"*<br>**Actual:** `ten-frame(size=10, A=1, B=0, hide=true)`<br>**Expected:** Dual Group A vs. Group B 10-frame / matching-dots comparison diagram | `src/math/printWorkspace/gradeK.ts` · `deriveGkUnit2` (`groupMatch`, lines 67–75): captures `Group A` (`a`) and discards `Group B` (`b`), returning a single `ten-frame`. |
| **RC-K8** | `K.G.B.4`, `K.G.A.2` (`gk-unit-7`, `gk-mixed`) | `blank-fallback`, `wrong-model` (Critical) | 39 (`K.G.B.4`) + 28 (`K.G.A.2`) (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"How many flat faces does a 3D cone (like a party hat) have?"* / *"Which 3D solid shape has 1 flat circle face..."*<br>**Actual:** `number-bond(whole=?, A=?, B=?, unknown=whole)`<br>**Expected:** 3D solid diagram (for face counting) or `undefined` anti-spoiler MCQ (for `"Which 3D solid shape..."`, matching `deriveGkUnit3` line 103) | `src/math/printWorkspace/gradeK.ts` · `deriveGkUnit7` (lines 283–329): lacks the `3D|solid|flat faces` guard present in `deriveGkUnit3`, hitting blank `number-bond` fallback; additionally `shared.ts` `getCandidateTopics('gk-mixed', 'K.G.B.4')` routes `gk-unit-3` (returns `undefined` for `3D`) directly into `gk-unit-7` fallback. |
| **RC-K9** | `K.MD.A.2` (`gk-unit-7`, `gk-mixed`) | `blank-fallback` (Major) & `wrong-model` (Critical) | 49 `blank-fallback` / 33 `wrong-model` (`exit-ticket`, `word-problem-studio`) | **Prompt:** *"Compare Big Sponge (2 blocks) and Small Brass Weight (6 blocks). Which one is heavier?"* / *"Compare Pencil (7 cubes) and Crayon (4 cubes). Which one is longer?"*<br>**Actual:** `ruler-measure(in, max=10, obj=none, hide=true)`<br>**Expected:** Balance scale / capacity container / two-bar length comparison diagram (`valA` vs `valB`), never a blank length ruler for weight or capacity | `src/math/printWorkspace/gradeK.ts` · `deriveGkUnit7` (lines 315–322): `/cube bar\|Compare .* and .*\. Which one is/i` returns a blank `ruler-measure` (`objectUnits` omitted) even for weight (`blocks`, `heavier`/`lighter`) and capacity (`scoops`, `holds more`) prompts. |

---

### 2.2 Grade 1 (5 Root Causes)

| ID | Standard / Unit | Category & Severity | Instances (Surfaces) | Sample Prompt & Actual vs. Expected | Exact Root Cause (`file` · `function` · lines) |
|---|---|---|---|---|---|
| **RC-1A** | `1.OA.D.7` (`g1-unit-2`, `g1-mixed`) | `missing-operand` (Major) | 56 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"Is this equation True or False? 10 = 9 + 1"* / *"7 + 3 = 6 + 4"*<br>**Actual:** `number-bond(whole=?, A=9, B=1, unknown=whole)`<br>**Expected:** Balance scale / dual-expression comparison diagram showing both LHS and RHS | `src/math/printWorkspace/grade1.ts` · `deriveG1Unit2` (`trueFalseMatch`, lines 124–152): checks `if (leftB !== null)` (drops RHS) else puts `rightA` and `rightB` into a single `number-bond` (dropping LHS). |
| **RC-1B** | `1.NBT.B.3` (`g1-unit-4`, `g1-mixed`) | `missing-operand` (Critical) | 75 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"Compare the two-digit numbers: 17 ___ 69"*<br>**Actual:** `base-ten-chart(H=0, T=1, O=7, hide=true)`<br>**Expected:** Side-by-side place-value comparison table (`place-value-table` with rows for both `17` and `69`) or dual base-ten visual | `src/math/printWorkspace/grade1.ts` · `deriveG1Unit4` (`cmpMatch`, lines 234–245): extracts only `cmpMatch[1]` (`a`) into `base-ten-chart` and discards `cmpMatch[2]` (`b`). |
| **RC-1C** | `1.MD.A.1` (`g1-unit-6`, `g1-mixed`) | `blank-fallback`, `wrong-model` (Critical) | 112 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"Order these three objects from longest to shortest: Acorn (4 cubes), Leaf (7 cubes), Twig (10 cubes)."*<br>**Actual:** `open-number-line(0..15, start=0, jumps=[], hide=true)`<br>**Expected:** Three-object labeled length comparison bars (`Acorn`, `Leaf`, `Twig` or unlabeled order strip) | `src/math/printWorkspace/grade1.ts` · `deriveG1Unit6` (lines 296–305): `/Order these three objects/i` returns an empty `0–15` `open-number-line`. |
| **RC-1D** | `1.MD.A.2` (`g1-unit-6`, `g1-mixed`) | `blank-fallback` (Major) | 110 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"You lay 1 cube and then 6 cubes more end-to-end along a marker with no gaps or overlaps. How many unit cubes long is the marker?"*<br>**Actual:** `ruler-measure(in, max=20, obj=none, hide=true)`<br>**Expected:** `ruler-measure` with `objectUnits` populated (`1 + 6 = 7`) and `objectLabel` (`Marker`) + `hideMeasurement: true` (matching `g1-length-measurement/worksheet.ts`), or segmented `1` + `6` cube bar | `src/math/printWorkspace/grade1.ts` · `deriveG1Unit6` (lines 307–315): `/unit cubes long/i` returns `ruler-measure` without `objectUnits` or `objectLabel`. (Note: showing the unnumbered bar with `hideMeasurement: true` lets students count the grid intervals without leaking `"7"`.) |
| **RC-1E** | `1.G.A.3` (`g1-unit-7`, `g1-mixed`) | `wrong-model`, `value-mismatch` (Critical) | 64 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"A circle is partitioned into 4 equal shares. What are these equal shares called?"*<br>**Actual:** `number-bond(whole=1, A=?, B=?, unknown=partA)`<br>**Expected:** Partitioned circle/rectangle/square divided into `2` or `4` equal shares (non-spoiling fraction-shape / unshaded strip) | `src/math/printWorkspace/grade1.ts` · `deriveG1Unit7` (lines 352–360): `/partitioned into (?:2\|4) equal shares/i` returns a `number-bond` with `whole: 1, partA: null, partB: null`. |

---

### 2.3 Grade 2 (5 Root Causes)

| ID | Standard / Unit | Category & Severity | Instances (Surfaces) | Sample Prompt & Actual vs. Expected | Exact Root Cause (`file` · `function` · lines) |
|---|---|---|---|---|---|
| **RC-2A** | `2.MD.A.1` (`g2-unit-3`, `g2-mixed`) | `wrong-model` (Critical) & `blank-fallback` (Major) | 40 `wrong-model` (`in`) + 38 `blank-fallback` (`cm`) (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"A chalk starts at 4 in and ends at 9 in on the inch ruler. How many inches long is it?"* / *"A brush starts at 3 cm and ends at 12 cm on the centimeter ruler..."*<br>**Actual:** `in` → `open-number-line(0..12, start=4, jumps=[])`; `cm` → `ruler-measure(cm, max=25, obj=none)`<br>**Expected:** Ruler (`in` or `cm`) showing an object bar spanning `[startTick, endTick]` (aligned at `startTick`, not `0`) | `src/math/printWorkspace/grade2.ts` · `deriveG2Unit3` (`brokenRulerMatch`, lines 140–160): splits `in` to an `open-number-line` (wrong model!) and `cm` to `ruler-measure` with `objectUnits` omitted (blank ruler, and `ruler-measure` currently only draws bars starting at `0`). |
| **RC-2B** | `2.MD.D.9` (`g2-unit-3`, `g2-mixed`) | `blank-fallback`, `wrong-model` (Critical) | 44 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"Line plot lengths of leaves (cm): 4, 5, 5, 6, 6, 6, 7. How many leaves were measured in all?"*<br>**Actual:** `open-number-line(0..25, start=0, jumps=[], hide=true)`<br>**Expected:** Line plot (`line-plot` in PDF / `g3-measurement-time` `line-plot` variant or whole-unit `line-plot` print component) with X-marks plotted for `4, 5, 5, 6, 6, 6, 7` | `src/math/printWorkspace/grade2.ts` · `deriveG2Unit3` (`lpMatch`, lines 183–217): falls back to an empty `open-number-line(0..max, jumps=[])` for total-count queries instead of plotting the whole-unit X-marks. |
| **RC-2C** | `2.NBT.A.4` (`g2-unit-5`, `g2-mixed`) | `missing-operand` (Critical) | 74 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"Compare the two 3-digit numbers: 145 ___ 289"*<br>**Actual:** `base-ten-chart(H=1, T=4, O=5, hide=true)`<br>**Expected:** Side-by-side place-value comparison table (`place-value-table` with rows for `145` and `289`) | `src/math/printWorkspace/grade2.ts` · `deriveG2Unit5` (`cmpMatch`, lines 281–292): extracts only `cmpMatch[1]` (`a`) into `base-ten-chart` and discards `cmpMatch[2]` (`b`). |
| **RC-2D** | `2.G.A.3` (`g2-unit-6`, `g2-mixed`) | `wrong-model` (Critical) | 34 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`) | **Prompt:** *"A circle is partitioned into 3 equal shares. What are these equal shares called?"*<br>**Actual:** `g3-equal-groups(array, 1×3)` (renders `"Rows × Cols: ____ × ____"` multiplication prompt!)<br>**Expected:** Partitioned shape (`circle`, `rectangle`, `square`) divided into `2`, `3`, or `4` equal shares | `src/math/printWorkspace/grade2.ts` · `deriveG2Unit6` (`sharesMatch`, lines 346–356): reuses `g3-equal-groups` (`variant: 'array'`), which prints multiplication rows/columns blanks (`Rows × Cols`) on a Grade 2 equal-shares geometry question. |
| **RC-2E** | `2.NBT.B.7` (`g2-unit-7`, `g2-mixed`, `unit-worksheet:g2-add-sub-1000-arrays`) | `missing-operand` (Critical) | 117 (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`, `unit-worksheet: 36`) | **Prompt:** *"Add within 1,000: 373 + 410 = ?"* / *"Model 151 with base-ten blocks and add 383: 151 + 383 = ?"* / *"Start with 670 in the base-ten chart and subtract 447: 670 − 447 = ?"*<br>**Actual:** `base-ten-chart(H=3, T=7, O=3, hide=true)` / `base-ten-chart(H=1, T=5, O=1)` (only 1st operand shown)<br>**Expected:** Vertical H/T/O addition/subtraction place-value table (or dual-operand base-ten model) showing both `a` and `b` | `src/math/printWorkspace/grade2.ts` · `deriveG2Unit7` (`addSubMatch`, lines 362–373) AND `src/units/g2-add-sub-1000-arrays/worksheet.ts` · `buildG2AddSub1000ArraysWorksheet` (lines 16–43): both populate `base-ten-chart` with only the first operand (`a`) and completely omit the second operand (`b`) and operator. |

---

### 2.4 Grades 3, 4, & 5 Rounding `pdfWorkspace` & Server PDF Renderer (6 Root Causes)

| ID | Standard / Surface | Category & Severity | Instances (Surfaces) | Sample Prompt & Actual vs. Expected | Exact Root Cause (`file` · `function` · lines) |
|---|---|---|---|---|---|
| **RC-3A** | `3.NBT.A.1` (`g3-unit-3`, `g3-mixed`, `server-pdf`) | `pdf-parity-mismatch`, `blank-fallback` (Major) | 78 `pdf-parity-mismatch` + 5 `server-pdf` `blank-fallback` (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`, `server-pdf`) | **Prompt:** *"Round 602 to the nearest 100."* / *"Round 225 to the nearest 10."*<br>**Actual:** `pdf:number-line(0..10, tickLabels=[all empty])` — draws a bare horizontal line with 11 unlabeled ticks and zero numbers<br>**Expected:** Non-spoiling rounding place-value chart / labeled benchmark number-line scaffold (e.g., `place-value-table` highlighting the target rounding digit or prompt-labeled blank benchmark slots `___ | ___ | ___`) | `src/math/printWorkspace/grade3.ts` · `deriveG3Unit3` (lines 100–110) omits `lower`/`mid`/`upper` to avoid spoiling, causing `g3WorksheetVisualToPdfWorkspace` (lines 539–557) to emit `number-line(0..10)` with 11 empty `tickLabels`. |
| **RC-4A** | `4.NF.C.7` (`g4-place-value-decimals`, `g4-unit-4`, `g4-mixed`) | `pdf-parity-mismatch` (Major) | 51 (`unit-worksheet: 12`, `exit-ticket: 25`, `review-packet: 3`, `word-problem-studio: 10`, `store-kit-manifest: 1`) | **Prompt:** *"Compare: 0.09 ___ 0.9"* / *"Compare 0.4 and 0.31 (<, =, or >)."*<br>**Actual:** `pdf:hundredths-grid(A=0, B=0)` (single unshaded 10×10 grid with zero labels)<br>**Expected:** Dual hundredths grids comparing both decimals (`0.09` and `0.9`, or `0.40` and `0.31`), matching `renderG4Visual.tsx` | `src/math/printWorkspace/grade4.ts` · `g4WorksheetVisualToPdfWorkspace` (lines 483–485): `if (visual.variant === 'hundredths-grid') return { kind: 'hundredths-grid' };` drops `visual.value` and `visual.secondValue` (whereas `PdfWorkspaceSchema` already supports `shadedA`, `shadedB`, and `drawHundredthsGrid` already renders side-by-side grids when `shadedB !== undefined`!). |
| **RC-4B** | `4.NBT.A.3` (`g4-unit-4`, `g4-mixed`, `server-pdf`) | `pdf-parity-mismatch`, `blank-fallback` (Major) | 64 `pdf-parity-mismatch` + 2 `server-pdf` `blank-fallback` (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`, `server-pdf`) | **Prompt:** *"Round 8,247 to the nearest 10."* / *"Round 47,682 to the nearest 1,000."*<br>**Actual:** `pdf:number-line(0..10, tickLabels=[all empty])` — draws a bare unlabeled 11-tick line<br>**Expected:** Non-spoiling multi-digit place-value table highlighting the rounding digit or labeled benchmark scaffold | `src/math/printWorkspace/grade4.ts` · `deriveG4Unit4` omits `lower`/`mid`/`upper` for `round-whole`, causing `g4WorksheetVisualToPdfWorkspace` (lines 455–474) to emit `number-line(0..10)` with 11 empty `tickLabels`. |
| **RC-5A** | `5.NBT.A.4` (`unit-5`, `mixed`, `server-pdf`) | `pdf-parity-mismatch`, `blank-fallback` (Major) | 124 `pdf-parity-mismatch` + 6 `server-pdf` `blank-fallback` (`exit-ticket`, `review-packet`, `word-problem-studio`, `store-kit-manifest`, `server-pdf`) | **Prompt:** *"Round 12.481 to the nearest tenth."* / *"Round 4.672 to the nearest tenth."*<br>**Actual:** `pdf:number-line(0..10, tickLabels=[all empty])` — draws a bare unlabeled 11-tick line<br>**Expected:** Non-spoiling decimal place-value table (`T | O | . | t | h | th` with input digits of `a`) or labeled benchmark scaffold | `src/math/printWorkspace/grade5.ts` · `deriveUnit5` (lines 155–165) omits `lower`/`mid`/`upper` for `round`, causing `g5WorksheetVisualToPdfWorkspace` (lines 341–360) to emit `number-line(0..10)` with 11 empty `tickLabels`. |
| **RC-S1** | `K.CC.B.4`, `K.CC.B.5`, `K.MD.B.3`, `5.NF.B.5` (`server-pdf`) | `pdf-parity-mismatch` (Major) | 9 (`server-pdf` across `exit-ticket: 6`, `review-packet: 1`, `unit-worksheet:fractions-ops: 2`) | **Prompt:** *"Count the cubes (● ● ●)..."* / *"Sorted 'Building Blocks' (Tall: ● ● ● ● ● ● \| ...)..."* / *"Compare without multiplying: 4.5 × 3/3  ○  4.5"*<br>**Actual:** `sanitizePdfText` strips `●` and `○` to `""`, producing `"Count the cubes ()"`, `"Tall:   |"`, and `"4.5 x 3/3    4.5"`<br>**Expected:** Map `●` → `'*'` and `○` → `'(__)'` (or `'( )'`) so dot counts and scaling comparison blanks survive PDF sanitization intact | `server/src/services/pdfGenerator.ts` · `sanitizePdfText` (lines 30–56) and `server/src/services/pdfWorkspaces.ts` · `sanitizeWorkspaceText` (lines 30–55): neither function maps `'●'` (U+25CF) or `'○'` (U+25CB) before stripping `[^\x20-\x7E\xA0-\xFF]`. |
| **RC-S2** | `4.OA.B.4` (`server-pdf`) | `pdf-parity-mismatch` (Major) | 11 (`server-pdf` across `unit-worksheet:g4-factors-multiples: 4`, `exit-ticket: 5`, `review-packet: 1`, `word-problem-studio: 1`) | **Prompt:** *"Is 21 prime or composite? Explain using its factor pairs."* / *"List all factor pairs and all factors of 12."* / *"Is the number 27 prime or composite?"*<br>**Actual:** `shape-diagram` renders the 12×6 grid without `"Area = 21"` / `"Factor pairs of 12"`<br>**Expected:** Render `shapeLabel` (`"Area = 21"`, `"Factor pairs of 12"`, etc.) above the sketch grid | `server/src/services/pdfWorkspaces.ts` · `drawShapeDiagram` (lines 1131–1144): when `spec.gridCols && spec.gridRows` is set, `drawShapeDiagram` executes `return;` at line 1143 **before** the `if (spec.shapeLabel)` block at lines 1150–1158. |

---

## 3. Ready-to-Execute Implementation Plan

All fixes below preserve existing `src/math/exitTicket/**` question behavior, obey `GEMINI.md` zero-inline-style and non-spoiling invariants (`src/security.test.ts`), and eliminate all 25 root causes cleanly across both Browser Print (`WorksheetPrintLayout` / `renderK2Visual.tsx`) and Cloud Vector PDF (`server/`).

### Phase A — Schema & Shared Visual Primitives (`src/components/worksheet/types.ts`, `server/src/schemas.ts`)

Add clean, minimal, non-spoiling visual variants (or optional fields on existing variants) so K–2 geometry, comparison, ordering, equal-shares, broken-ruler, and whole-unit line-plot questions have exact visual mediums on both Print and Cloud PDF:

1. **Extend `K2WorksheetVisual` (`src/components/worksheet/types.ts`) & `PdfWorkspaceSchema` (`server/src/schemas.ts`):**
   - **New `k2-compare-groups` (or extend `ten-frame` / `base-ten-chart`):**
     - `kind: 'k2-compare'` (`variant: 'ten-frames' | 'number-line' | 'balance-eq' | 'length-order' | 'weight-capacity'`, `labelA?: string`, `valueA?: number`, `labelB?: string`, `valueB?: number`, `items?: Array<{ label: string; units: number }>`, `unitLabel?: string`, `hideComparison?: boolean`) — covers:
       - **RC-K5 & RC-K6 (`K.CC.C.7`):** Marked two-point `0–10` comparison line (both `a` and `b` plotted as distinct amber/indigo dots on `0–10`, zero addition-jump arcs, `___` symbol circle or `More/Fewer` question prompt).
       - **RC-K7 (`K.CC.C.6`):** Side-by-side dual 10-frames (`Group A` and `Group B`, `hideCount: true`).
       - **RC-K9 (`K.MD.A.2`):** Side-by-side balance pan / capacity scoop / two-bar length comparison (`labelA` vs `labelB`, no length ruler for weight/capacity!).
       - **RC-1A (`1.OA.D.7`):** Balance scale showing LHS (`leftA + leftB`) and RHS (`rightA + rightB`) with `= ?` pivot.
       - **RC-1C (`1.MD.A.1`):** Three-object unlabeled/labeled horizontal comparison bars (`items` sorted or presented matching prompt).
   - **New `k2-shape-diagram`:**
     - `kind: 'k2-shape-diagram'` (`variant: 'flat-shape' | 'solid-shape' | 'position' | 'shape-puzzle' | 'equal-shares'`, `shapeId?: string`, `rotationDeg?: number`, `shares?: 2 | 3 | 4`, `shareShape?: 'circle' | 'rectangle' | 'square'`, `subjectLabel?: string`, `anchorLabel?: string`, `positionHint?: string`, `targetName?: string`, `pieceName?: string`)
     - **Anti-Spoiler Rule:**
       - For `flat-shape` attribute questions (`RC-K1`: *"How many straight sides does a triangle (turned 45°) have?"*), render the rotated outline (`triangle`, `square`, `rectangle`, `hexagon`, `circle`) at `rotationDeg` (`0`, `45`, `180`) with **no side/corner count badge** so the student actually counts the straight sides/corners on the tilted shape!
       - For `solid-shape` face-counting questions (`RC-K8`: *"How many flat faces does a 3D cone have?"*), render the 3D wireframe/shaded solid (`cube`, `sphere`, `cone`, `cylinder`) with **no face-count number**.
       - For `Which flat shape` (`RC-K2`) and `Which 3D solid shape` (`RC-K8`), return `undefined` (matching `1.G.A.1` / `2.G.A.1` / `3.G.A.1`) so drawing the single named shape does not spoil the MCQ!
       - For `position` (`RC-K3`), render a neutral two-box scene diagram showing `subjectLabel` and `anchorLabel` or spatial mat frame without printing the answer word.
       - For `shape-puzzle` (`RC-K4`), render the **target outline only** (`targetName`) with a dashed interior (`?` pieces) so students visualize fitting `pieceName` inside without pre-drawn answer lines.
       - For `equal-shares` (`RC-1E`, `RC-2D`), render the `shareShape` (`circle`, `rectangle`, `square`) partitioned into `2`, `3`, or `4` equal unshaded parts with **no** `"Halves" / "Thirds" / "Fourths"` text label.
   - **Extend `ruler-measure` (`startUnit?: number`) & `open-number-line` / `line-plot`:**
     - Add optional `startUnit?: number` (default `0`) to `ruler-measure` in `src/components/worksheet/types.ts` and `server/src/schemas.ts` so broken-ruler problems (`RC-2A`: *"starts at 4 in and ends at 9 in"*) draw the object bar from `startUnit` to `startUnit + objectUnits` cleanly without spoiling the length!
     - Reuse existing `g3-measurement-time` `line-plot` (in `renderG3Visual.tsx`) or add `labels`/`counts` whole-unit support to `line-plot` for `RC-2B` (`2.MD.D.9`), mapping cleanly to PDF `line-plot`!
   - **Reuse `place-value-table` / `g3-add-sub-1000` (`RC-1B`, `RC-2C`, `RC-2E`):**
     - `1.NBT.B.3` (`Compare: a ___ b`), `2.NBT.A.4` (`Compare: a ___ b`), and `2.NBT.B.7` (`Add/Subtract within 1,000: a ± b`) map directly to existing `g4-place-value-decimals` (`variant: 'place-value'`) / `g3-add-sub-1000` (`variant: 'add' | 'sub'`) or a K–2 `place-value-compare` visual — zero new PDF schema needed because `place-value-table` already exists in `server/src/schemas.ts`!

---

### Phase B — Print & PDF Visual Derivers (`src/math/printWorkspace/*.ts`)

**Disjoint Owned Files:** `src/math/printWorkspace/{gradeK,grade1,grade2,grade3,grade4,grade5,k2,index,shared}.ts`, `src/units/gk-compare-numbers/worksheet.ts`, `src/units/g2-add-sub-1000-arrays/worksheet.ts`

1. **`src/math/printWorkspace/gradeK.ts` & `src/units/gk-compare-numbers/worksheet.ts`:**
   - `deriveGkUnit2` & `buildGkCompareNumbersWorksheet` (fixes **RC-K5, RC-K6, RC-K7**):
     - `Group A has a ... and Group B has b ...` → `{ kind: 'k2-compare', variant: 'ten-frames', labelA: 'Group A', valueA: a, labelB: 'Group B', valueB: b, hideComparison: true }`.
     - `Compare the two written numbers ...: a ___ b` & `Compare the numbers a and b. Write >, <, or =.` (in `src/units/gk-compare-numbers/worksheet.ts`) → `{ kind: 'k2-compare', variant: 'number-line', valueA: a, valueB: b, hideComparison: true }` (two plotted dots, zero addition jump arcs; keep `askGreater` `"Start at minVal and jump +diff"` as `open-number-line`).
     - `Which number is (MORE|FEWER) ... between a ... and b ...` → `{ kind: 'k2-compare', variant: 'number-line', valueA: a, valueB: b, hideComparison: true }`.
   - `deriveGkUnit3` (fixes **RC-K1, RC-K2, RC-K3, RC-K4**):
     - `How many (straight sides|corners) does a (circle|triangle|square|rectangle|hexagon) (sitting flat|turned 45°|turned upside down) have?` → `{ kind: 'k2-shape-diagram', variant: 'flat-shape', shapeId, rotationDeg }` (`sitting flat` → `0`, `turned 45°` → `45`, `turned upside down` → `180`).
     - `Which flat shape is ...` → `return undefined` (anti-spoiler MCQ).
     - `position word` (`Picture clue: ...`) → `{ kind: 'k2-shape-diagram', variant: 'position', subjectLabel, anchorLabel }`.
     - `Shape puzzle: ... build 1 (targetName)` → `{ kind: 'k2-shape-diagram', variant: 'shape-puzzle', targetName, pieceName }`.
   - `deriveGkUnit7` (fixes **RC-K8, RC-K9**):
     - `How many flat faces does a 3D (cube|sphere|cone|cylinder)` → `{ kind: 'k2-shape-diagram', variant: 'solid-shape', shapeId }`.
     - `Which 3D solid shape` → `return undefined` (anti-spoiler MCQ).
     - `Line up the ... cube bar` → `{ kind: 'ruler-measure', unit: 'in', maxUnits: 10, objectUnits: firstPart + secondPart, objectLabel, hideMeasurement: true }`.
     - `Compare A (vA unit) and B (vB unit). Which one is (longer|shorter|heavier|lighter|holds more|holds less)?` → if `longer|shorter`, use `k2-compare` (`variant: 'length-order'`, `items: [A, B]`); if weight/capacity, use `k2-compare` (`variant: 'weight-capacity'`, `labelA`, `valueA`, `labelB`, `valueB`, `unitLabel`).
     - Remove the blind `return { kind: 'number-bond', whole: null, ... }` fallback so unhandled prompts don't silently draw blank number bonds.

2. **`src/math/printWorkspace/grade1.ts`:**
   - `deriveG1Unit2` (fixes **RC-1A**):
     - `Is this equation True or False? <exprA> = <exprB>` → `{ kind: 'k2-compare', variant: 'balance-eq', labelA: exprA, labelB: exprB }`.
   - `deriveG1Unit4` (fixes **RC-1B**):
     - `Compare the two-digit numbers: a ___ b` → two-row T/O comparison table (`g4-place-value-decimals` `place-value` or `k2-compare` / `place-value-table` in PDF with `columns: ['T', 'O'], seedRows: [[tA, oA], [tB, oB]]`).
   - `deriveG1Unit6` (fixes **RC-1C, RC-1D**):
     - `Order these three objects from ...: A (x cubes), B (y cubes), C (z cubes)` → `{ kind: 'k2-compare', variant: 'length-order', items: [A, B, C], unitLabel: 'cubes' }`.
     - `You lay a cubes and then b cubes more end-to-end along a <obj>` → `{ kind: 'ruler-measure', unit: 'in', maxUnits: Math.max(15, a + b + 2), objectUnits: a + b, objectLabel: obj, hideMeasurement: true }`.
   - `deriveG1Unit7` (fixes **RC-1E**):
     - `A (circle|rectangle|square) is partitioned into (2|4) equal shares` → `{ kind: 'k2-shape-diagram', variant: 'equal-shares', shareShape, shares }`.

3. **`src/math/printWorkspace/grade2.ts` & `src/units/g2-add-sub-1000-arrays/worksheet.ts`:**
   - `deriveG2Unit3` (fixes **RC-2A, RC-2B**):
     - `A <obj> starts at s (in|cm) and ends at e (in|cm)` → `{ kind: 'ruler-measure', unit, maxUnits: unit === 'in' ? 12 : 25, startUnit: s, objectUnits: e - s, objectLabel: obj, hideMeasurement: true }`.
     - `Line plot lengths of <items> (in|cm): v1, v2, ...` → `{ kind: 'g3-measurement-time', variant: 'line-plot', linePlotQuarters: vals.map(v => v * 4), linePlotLabel: items }` (or dedicated whole-unit line-plot mapping cleanly to PDF `line-plot` with integer labels!).
   - `deriveG2Unit5` (fixes **RC-2C**):
     - `Compare the two 3-digit numbers: a ___ b` → two-row H/T/O comparison table (`g4-place-value-decimals` or `k2-compare` → PDF `place-value-table` with `['H', 'T', 'O']` and both numbers!).
   - `deriveG2Unit6` (fixes **RC-2D**):
     - `A (circle|rectangle|square) is partitioned into (2|3|4) equal shares` → `{ kind: 'k2-shape-diagram', variant: 'equal-shares', shareShape, shares }`.
   - `deriveG2Unit7` & `buildG2AddSub1000ArraysWorksheet` (fixes **RC-2E**):
     - `(Add|Subtract) within 1,000: a (+|−) b = ?` (`deriveG2Unit7`) and `Model a with base-ten blocks and add b` / `Start with a in the base-ten chart and subtract b` (`src/units/g2-add-sub-1000-arrays/worksheet.ts`) → `{ kind: 'g3-add-sub-1000', variant: op === '+' ? 'add' : 'sub', a, b }` (renders clean H/T/O stacked grid with carry/borrow row and maps directly to PDF `place-value-table` with both `a` and `b`!).

4. **`src/math/printWorkspace/{grade3,grade4,grade5,k2}.ts`:**
   - Fix **RC-3A, RC-4B, RC-5A** (Rounding `pdfWorkspace` blank `0..10` `number-line` in `grade3.ts` lines 539–557, `grade4.ts` lines 455–474, `grade5.ts` lines 341–360):
     - When `visual.lower` / `visual.mid` / `visual.upper` are omitted (non-spoiling mode), emit a **place-value table** (`kind: 'place-value-table'`) seeded with the input number `a` (`['Th','H','T','O']` for G3, `['HTh','TTh','Th','H','T','O']` for G4, `['T','O','.','t','h','th']` for G5) rather than a blank `0..10` `number-line` with 11 empty `tickLabels`!
   - Fix **RC-4A** in `g4WorksheetVisualToPdfWorkspace` (`grade4.ts` lines 483–485):
     - Convert `visual.value` and `visual.secondValue` decimal strings into `shadedA` and `shadedB` hundredths counts (`Math.round(dec * 100) % 100`, or `0` if whole) and pass `{ kind: 'hundredths-grid', shadedA, shadedB, ...(visual.secondValue ? { labelA: visual.value, labelB: visual.secondValue } : {}) }` so both comparison grids and labels appear in the PDF!
   - Update `k2WorksheetVisualToPdfWorkspace` (`src/math/printWorkspace/k2.ts`) to map `k2-compare`, `k2-shape-diagram`, and `ruler-measure.startUnit` to their matching `PdfWorkspaceSpec` equivalents.

---

### Phase C — Print Renderers & Server Vector PDF Renderers

**Disjoint Owned Files:**
- Browser Print: `src/components/worksheet/renderK2Visual.tsx` (plus `renderG4Visual.tsx` if decimal comparison grids should also show shaded hundredths/dual grids cleanly, and `WorksheetPrintLayout.tsx` dispatch if needed).
- Server PDF: `server/src/services/pdfGenerator.ts`, `server/src/services/pdfWorkspaces.ts`.

1. **Browser Print (`src/components/worksheet/renderK2Visual.tsx`):**
   - Implement `PrintK2Compare` (dual 10-frames, dual-dot `0–10` comparison line, balance scale equation, 3-bar length comparison, weight/capacity pan cards — strictly zero inline `style=`, SVG geometry + Tailwind classes only).
   - Implement `PrintK2ShapeDiagram` (rotated 2D shapes `transform="rotate(...)"`, 3D solid SVG outlines, position-scene cue box, puzzle target outline, and equal-shares partitioned `circle` / `rectangle` / `square`).
   - Update `PrintRulerMeasure` to offset the green object bar by `startUnit * stepW` when `startUnit > 0`.

2. **Server PDF (`server/src/services/pdfGenerator.ts`, `server/src/services/pdfWorkspaces.ts`):**
   - Fix **RC-S1 (`sanitizePdfText` & `sanitizeWorkspaceText`):** Map `'●'` → `'*'` and `'○'` → `'(__)'` so dot-counting prompts (`K.CC.B.4`, `K.CC.B.5`, `K.MD.B.3`) never collapse `(● ● ●)` into `()` and scaling prompts (`5.NF.B.5`, `fractions-ops` worksheet) never lose the `○` comparison placeholder! Also verify any other Unicode glyphs across all 48 exit ticket and worksheet builders (`°`, `−`, `×`, `÷`, `≤`, `≥`, `≠`, `·`, `—`, `–`, `…`) remain covered.
   - Fix **RC-S2 (`drawShapeDiagram` in `server/src/services/pdfWorkspaces.ts`):** Render `spec.shapeLabel` (`"Area = 27"`, `"Factor pairs of 12"`, etc.) **before** the `if (spec.gridCols && spec.gridRows)` grid loop and offset `gy` by `labelTop` so grid-based factor-pair diagrams preserve their area/title label in PDFs!
   - Implement `drawK2Compare`, `drawK2ShapeDiagram`, `ruler-measure.startUnit` offset, and dual `hundredths-grid` labels (`labelA` / `labelB`) in `pdfWorkspaces.ts`.

---

### Phase D — Store-Kit Sync & Guardrail Verification

1. **Manifest Refresh:** After Phases A–C land, run `npm.cmd run export:k5-manifest` to regenerate `store-kit/out/k5-curriculum-manifest.json` so `store-kit-manifest` (`40` findings) drops to `0`.
2. **Spiral Workspace Audit Note:** `store-kit-pdf` (`28` cards) and `store-kit-anchor` (`6` SVG charts) currently have `0` findings, but `store-kit/templates/spiralWorkspaces.ts` still contains hardcoded templates (`renderPictureGraphWorkspace`, `renderHundredthsGridWorkspace`, `renderUnknownFactorWorkspace` default `5/20`) that are fragile if future seeds/prompts change; parameterize them from `promptText` in a follow-up cleanup if new SKUs expand `spiralWorkspaces.ts`.
3. **New Regression Tests to Add During Fix Execution:**
   - Extend `src/math/printWorkspace.test.ts` and `src/math/diagramAudit.test.ts` to assert:
     - All 3 screenshot cases (`gk-unit-3` rotated triangle, `gk-unit-2` fewer comparison, `gk-unit-5` matched `10 = 1 + ?`) produce expected non-spoiling visuals.
     - `node scripts/auditDiagramMismatches.ts` produces **`0` findings across all 8 surfaces** (`totalFindings === 0`, `uniqueFindings === 0`).
   - Extend `server/src/services/pdfGenerator.test.ts` to verify:
     - `K.CC.B.4` / `K.MD.B.3` prompts containing `●` preserve counter markers in extracted PDF text.
     - `shape-diagram` with `gridCols`/`gridRows` and `shapeLabel: 'Area = 27'` renders `'Area = 27'` on Page 1.
     - `hundredths-grid` with `shadedA`/`shadedB` renders both grids cleanly.

---

## 4. Mandatory Non-Negotiable Constraints & Verification Commands

- **Constraints (`GEMINI.md`, `src/security.test.ts`):**
  - Zero inline `style={{...}}` or `style="..."` in `.ts`/`.tsx` under `src/`.
  - Zero `http://`/`https://` strings, storage APIs, or runtime `.tsx` imports inside `src/math/`.
  - Zero answer leakage on Page 1 (`expectedDisplay` absent from student page SVG/PDF text unless already in `prompt`/`choices`).
  - Zero AI/LLM copy in `store-kit/`.
  - Falsy-zero Kindergarten safety (`grade !== undefined`, never `if (grade)`).

- **Full Verification Gate (must all exit `0` after fix implementation):**
  ```powershell
  $env:PATH = "C:\Program Files\nodejs;C:\Program Files\Git\cmd;C:\Program Files\GitHub CLI;$env:PATH"
  node scripts/auditDiagramMismatches.ts
  npm.cmd run typecheck
  npm.cmd test
  npx.cmd vitest run --root store-kit
  Push-Location server; npm.cmd run typecheck; npm.cmd test; Pop-Location
  $env:VITE_ENFORCE_HTTPS='true'; npm.cmd run build
  ```
