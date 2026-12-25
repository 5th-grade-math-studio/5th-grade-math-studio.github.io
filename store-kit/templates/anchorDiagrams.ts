export interface StrategyAnchorChart {
  id: string;
  chartNumber: number;
  gradeLabel: string;
  gradePillClass: 'pill-g3' | 'pill-g4' | 'pill-g5';
  titleEn: string;
  titleEs: string;
  standard: string;
  studioPath: string;
  studioLabel: string;
  exampleHeading: string;
  svgDiagram: string;
  stepsEn: string[];
  stepsEs: string[];
  familyQuestionsEn: string[];
  familyQuestionsEs: string[];
}

export const STRATEGY_ANCHOR_CHARTS: readonly StrategyAnchorChart[] = [
  {
    id: 'equal-groups-arrays',
    chartNumber: 1,
    gradeLabel: 'Grade 3',
    gradePillClass: 'pill-g3',
    titleEn: 'Equal Groups & Split Tile Arrays',
    titleEs: 'Grupos iguales y matrices divididas',
    standard: '3.OA.A.1–3, 3.MD.C.7',
    studioPath: '/g3/unit-1/equal-groups?mode=demo',
    studioLabel: 'Equal Groups Studio',
    exampleHeading: 'Split 4 × 6 into friendly facts: (4 × 5) + (4 × 1)',
    svgDiagram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 230">
      <rect x="0" y="0" width="680" height="230" rx="14" fill="#FAF7F2" stroke="#DFD7CB" stroke-width="2"/>
      <!-- Left: 4 x 5 Amber/Slate array -->
      <text x="152" y="26" text-anchor="middle" font-size="14" font-weight="800" fill="#0F172A">4 rows × 5 columns = 20</text>
      <text x="342" y="26" text-anchor="middle" font-size="14" font-weight="800" fill="#065F46">4 × 1 = 4</text>
      <g>
        <!-- Row 0 -->
        <rect x="44" y="40" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="88" y="40" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="132" y="40" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="176" y="40" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="220" y="40" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <!-- Row 1 -->
        <rect x="44" y="78" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="88" y="78" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="132" y="78" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="176" y="78" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="220" y="78" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <!-- Row 2 -->
        <rect x="44" y="116" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="88" y="116" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="132" y="116" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="176" y="116" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="220" y="116" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <!-- Row 3 -->
        <rect x="44" y="154" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="88" y="154" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="132" y="154" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="176" y="154" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
        <rect x="220" y="154" width="38" height="32" rx="7" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
      </g>
      <!-- Dashed split line -->
      <line x1="290" y1="32" x2="290" y2="194" stroke="#0F766E" stroke-width="3" stroke-dasharray="7 5"/>
      <!-- Right: 4 x 1 Emerald column -->
      <g>
        <rect x="323" y="40" width="38" height="32" rx="7" fill="#D1FAE5" stroke="#10B981" stroke-width="2"/>
        <rect x="323" y="78" width="38" height="32" rx="7" fill="#D1FAE5" stroke="#10B981" stroke-width="2"/>
        <rect x="323" y="116" width="38" height="32" rx="7" fill="#D1FAE5" stroke="#10B981" stroke-width="2"/>
        <rect x="323" y="154" width="38" height="32" rx="7" fill="#D1FAE5" stroke="#10B981" stroke-width="2"/>
      </g>
      <!-- Row labels -->
      <text x="26" y="61" text-anchor="middle" font-size="13" font-weight="800" fill="#475569">1</text>
      <text x="26" y="99" text-anchor="middle" font-size="13" font-weight="800" fill="#475569">2</text>
      <text x="26" y="137" text-anchor="middle" font-size="13" font-weight="800" fill="#475569">3</text>
      <text x="26" y="175" text-anchor="middle" font-size="13" font-weight="800" fill="#475569">4</text>
      <!-- Skip count footer -->
      <text x="152" y="210" text-anchor="middle" font-size="13" font-weight="800" fill="#92400E">5 · 10 · 15 · 20</text>
      <text x="342" y="210" text-anchor="middle" font-size="13" font-weight="800" fill="#065F46">+ 4</text>
      <!-- Equation Summary Card -->
      <rect x="405" y="42" width="250" height="148" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <text x="530" y="70" text-anchor="middle" font-size="13" font-weight="800" fill="#0F766E">DISTRIBUTIVE PROPERTY</text>
      <text x="530" y="99" text-anchor="middle" font-size="22" font-weight="900" fill="#0F172A">4 × 6 = ?</text>
      <rect x="424" y="114" width="212" height="30" rx="8" fill="#EEF2F6"/>
      <text x="530" y="134" text-anchor="middle" font-size="14" font-weight="800" fill="#1E293B">(4 × 5) + (4 × 1)</text>
      <text x="530" y="170" text-anchor="middle" font-size="16" font-weight="900" fill="#065F46">20 + 4 = 24</text>
      <text x="530" y="210" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">Flip it: 6 × 4 = 24 (Commutative)</text>
    </svg>`,
    stepsEn: [
      'Build the total as equal rows (groups) and columns.',
      'Skip count by the friendliest part first (like 5s or 2s).',
      'Draw a vertical dashed line to split one hard fact into two easy facts.',
      'Add both partial areas to find the total product: 20 + 4 = 24.',
    ],
    stepsEs: [
      'Construya el total como filas iguales (grupos) y columnas.',
      'Cuente en saltos usando primero la parte más fácil (como de 5 o de 2).',
      'Trace una línea punteada para dividir una multiplicación difícil en dos fáciles.',
      'Sume ambas áreas parciales para hallar el producto total: 20 + 4 = 24.',
    ],
    familyQuestionsEn: [
      'How many equal rows do you see, and how many are in each row?',
      'Could you split 6 columns another way (like 3 + 3)? Does the total stay 24?',
    ],
    familyQuestionsEs: [
      '¿Cuántas filas iguales ves y cuántos objetos hay en cada fila?',
      '¿Puedes dividir las 6 columnas de otra forma (como 3 + 3)? ¿Sigue siendo 24 el total?',
    ],
  },
  {
    id: 'area-model-standard-algo',
    chartNumber: 2,
    gradeLabel: 'Grades 4–5',
    gradePillClass: 'pill-g5',
    titleEn: 'Area Model & Standard Algorithm Multiplication',
    titleEs: 'Modelo de área y algoritmo estándar',
    standard: '4.NBT.B.5, 5.NBT.B.5',
    studioPath: '/unit-4/multiply?mode=demo',
    studioLabel: 'Multiplication Studio',
    exampleHeading: 'Two connected ways to multiply 34 × 26 = 884',
    svgDiagram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 250">
      <rect x="0" y="0" width="680" height="250" rx="14" fill="#FAF7F2" stroke="#DFD7CB" stroke-width="2"/>
      <!-- LEFT: 2x2 Area Model -->
      <text x="200" y="26" text-anchor="middle" font-size="14" font-weight="900" fill="#0F766E">1. AREA MODEL (BREAK APART)</text>
      <text x="150" y="50" text-anchor="middle" font-size="15" font-weight="900" fill="#1E293B">30</text>
      <text x="290" y="50" text-anchor="middle" font-size="15" font-weight="900" fill="#1E293B">4</text>
      <text x="58" y="97" text-anchor="end" font-size="15" font-weight="900" fill="#92400E">20</text>
      <text x="58" y="168" text-anchor="end" font-size="15" font-weight="900" fill="#92400E">6</text>
      <!-- Top Row Boxes -->
      <rect x="70" y="60" width="160" height="66" rx="8" fill="#EEF2F6" stroke="#CBD5E1" stroke-width="2"/>
      <text x="150" y="88" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">20 × 30</text>
      <text x="150" y="112" text-anchor="middle" font-size="22" font-weight="900" fill="#1E293B">600</text>
      <rect x="236" y="60" width="108" height="66" rx="8" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
      <text x="290" y="88" text-anchor="middle" font-size="12" font-weight="700" fill="#92400E">20 × 4</text>
      <text x="290" y="112" text-anchor="middle" font-size="22" font-weight="900" fill="#92400E">80</text>
      <!-- Bottom Row Boxes -->
      <rect x="70" y="132" width="160" height="66" rx="8" fill="#FFE4E6" stroke="#FB7185" stroke-width="2"/>
      <text x="150" y="160" text-anchor="middle" font-size="12" font-weight="700" fill="#9F1239">6 × 30</text>
      <text x="150" y="184" text-anchor="middle" font-size="22" font-weight="900" fill="#9F1239">180</text>
      <rect x="236" y="132" width="108" height="66" rx="8" fill="#D1FAE5" stroke="#10B981" stroke-width="2"/>
      <text x="290" y="160" text-anchor="middle" font-size="12" font-weight="700" fill="#065F46">6 × 4</text>
      <text x="290" y="184" text-anchor="middle" font-size="22" font-weight="900" fill="#065F46">24</text>
      <!-- Row sums -->
      <text x="355" y="98" font-size="13" font-weight="800" fill="#475569">= 680</text>
      <text x="355" y="170" font-size="13" font-weight="800" fill="#065F46">= 204</text>
      <rect x="70" y="208" width="274" height="30" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="207" y="228" text-anchor="middle" font-size="13" font-weight="800" fill="#0F172A">600 + 80 + 180 + 24 = 884</text>
      <!-- Divider -->
      <line x1="414" y1="20" x2="414" y2="236" stroke="#DFD7CB" stroke-width="2" stroke-dasharray="6 4"/>
      <!-- RIGHT: Standard Algorithm with carry -->
      <text x="546" y="26" text-anchor="middle" font-size="14" font-weight="900" fill="#0F766E">2. STANDARD ALGORITHM</text>
      <rect x="444" y="42" width="204" height="194" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <!-- Carry digit above tens -->
      <circle cx="534" cy="68" r="12" fill="#E0E7FF" stroke="#6366F1" stroke-width="1.5"/>
      <text x="534" y="73" text-anchor="middle" font-size="13" font-weight="900" fill="#3730A3">2</text>
      <text x="598" y="72" text-anchor="start" font-size="10" font-weight="800" fill="#3730A3">← carry</text>
      <!-- Main problem -->
      <text x="534" y="106" text-anchor="middle" font-size="26" font-weight="900" fill="#1E293B">3</text>
      <text x="564" y="106" text-anchor="middle" font-size="26" font-weight="900" fill="#1E293B">4</text>
      <text x="502" y="134" text-anchor="middle" font-size="24" font-weight="900" fill="#92400E">×</text>
      <text x="534" y="134" text-anchor="middle" font-size="26" font-weight="900" fill="#92400E">2</text>
      <text x="564" y="134" text-anchor="middle" font-size="26" font-weight="900" fill="#92400E">6</text>
      <line x1="482" y1="142" x2="586" y2="142" stroke="#0F172A" stroke-width="3"/>
      <!-- Partial product 1 -->
      <text x="504" y="168" text-anchor="middle" font-size="24" font-weight="900" fill="#065F46">2</text>
      <text x="534" y="168" text-anchor="middle" font-size="24" font-weight="900" fill="#065F46">0</text>
      <text x="564" y="168" text-anchor="middle" font-size="24" font-weight="900" fill="#065F46">4</text>
      <text x="580" y="164" font-size="10" font-weight="800" fill="#065F46">6×34</text>
      <!-- Partial product 2 -->
      <text x="478" y="196" text-anchor="middle" font-size="20" font-weight="900" fill="#9F1239">+</text>
      <text x="504" y="196" text-anchor="middle" font-size="24" font-weight="900" fill="#9F1239">6</text>
      <text x="534" y="196" text-anchor="middle" font-size="24" font-weight="900" fill="#9F1239">8</text>
      <text x="564" y="196" text-anchor="middle" font-size="24" font-weight="900" fill="#3730A3">0</text>
      <text x="580" y="192" font-size="10" font-weight="800" fill="#9F1239">20×34</text>
      <line x1="482" y1="204" x2="586" y2="204" stroke="#0F172A" stroke-width="3"/>
      <!-- Final product -->
      <text x="504" y="229" text-anchor="middle" font-size="25" font-weight="900" fill="#0F172A">8</text>
      <text x="534" y="229" text-anchor="middle" font-size="25" font-weight="900" fill="#0F172A">8</text>
      <text x="564" y="229" text-anchor="middle" font-size="25" font-weight="900" fill="#0F172A">4</text>
    </svg>`,
    stepsEn: [
      'Step 1 (Ones): 6 × 4 = 24. Write 4 below the bar and carry 2 above the 3.',
      'Step 2 (Tens): 6 × 3 = 18, plus the carried 2 = 20. First row: 204.',
      'Step 3 (Placeholder 0): Place a 0 in the ones column because you multiply by 20 (not 2).',
      'Step 4 (20 × 34): 2 × 4 = 8, 2 × 3 = 6 → 680. Add 204 + 680 = 884.',
    ],
    stepsEs: [
      'Paso 1 (Unidades): 6 × 4 = 24. Escriba 4 abajo y lleve 2 arriba del 3.',
      'Paso 2 (Decenas): 6 × 3 = 18, más el 2 llevado = 20. Primera fila: 204.',
      'Paso 3 (Cero de posición 0): Coloque un 0 en las unidades porque multiplica por 20 (no por 2).',
      'Paso 4 (20 × 34): 2 × 4 = 8, 2 × 3 = 6 → 680. Sume 204 + 680 = 884.',
    ],
    familyQuestionsEn: [
      'Where do you see 204 and 680 inside the 2×2 area model?',
      'Why do we place an indigo 0 in the second row before multiplying by 2?',
    ],
    familyQuestionsEs: [
      '¿Dónde ves 204 y 680 dentro del modelo de área de 2×2?',
      '¿Por qué ponemos un 0 en la segunda fila antes de multiplicar por 2?',
    ],
  },
  {
    id: 'box-division-fractions',
    chartNumber: 3,
    gradeLabel: 'Grades 4–5',
    gradePillClass: 'pill-g4',
    titleEn: 'Box Division with Fractional Remainders',
    titleEs: 'División en cajas con residuo fraccionario',
    standard: '4.NBT.B.6, 5.NBT.B.6, 5.NF.B.3',
    studioPath: '/division?mode=demo',
    studioLabel: 'Box Division Studio',
    exampleHeading: 'Step-by-step division: 145 ÷ 4 = 36 1/4',
    svgDiagram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 230">
      <rect x="0" y="0" width="680" height="230" rx="14" fill="#FAF7F2" stroke="#DFD7CB" stroke-width="2"/>
      <!-- Divisor badge -->
      <rect x="24" y="88" width="62" height="58" rx="12" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2.5"/>
      <text x="55" y="109" text-anchor="middle" font-size="10" font-weight="800" fill="#92400E">DIVISOR</text>
      <text x="55" y="135" text-anchor="middle" font-size="24" font-weight="900" fill="#92400E">4</text>
      <!-- Box 1: Hundreds -->
      <rect x="108" y="34" width="134" height="32" rx="8" fill="#D1FAE5" stroke="#10B981" stroke-width="2"/>
      <text x="175" y="55" text-anchor="middle" font-size="18" font-weight="900" fill="#065F46">0</text>
      <rect x="108" y="72" width="134" height="106" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
      <text x="175" y="102" text-anchor="middle" font-size="22" font-weight="900" fill="#1E293B">1</text>
      <text x="175" y="126" text-anchor="middle" font-size="16" font-weight="800" fill="#9F1239">− 0</text>
      <line x1="130" y1="134" x2="220" y2="134" stroke="#9F1239" stroke-width="2"/>
      <text x="175" y="158" text-anchor="middle" font-size="18" font-weight="900" fill="#3730A3">1</text>
      <!-- Carry arrow 1 -> 14 -->
      <path d="M 222 152 Q 254 146 270 104" fill="none" stroke="#6366F1" stroke-width="2.5" stroke-dasharray="5 3"/>
      <polygon points="271,99 264,108 275,110" fill="#6366F1"/>
      <!-- Box 2: Tens -->
      <rect x="260" y="34" width="134" height="32" rx="8" fill="#D1FAE5" stroke="#10B981" stroke-width="2"/>
      <text x="327" y="55" text-anchor="middle" font-size="18" font-weight="900" fill="#065F46">3</text>
      <rect x="260" y="72" width="134" height="106" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
      <text x="327" y="102" text-anchor="middle" font-size="22" font-weight="900" fill="#1E293B"><tspan fill="#3730A3">1</tspan>4</text>
      <text x="327" y="126" text-anchor="middle" font-size="16" font-weight="800" fill="#9F1239">− 12</text>
      <line x1="282" y1="134" x2="372" y2="134" stroke="#9F1239" stroke-width="2"/>
      <text x="327" y="158" text-anchor="middle" font-size="18" font-weight="900" fill="#3730A3">2</text>
      <!-- Carry arrow 2 -> 25 -->
      <path d="M 374 152 Q 406 146 422 104" fill="none" stroke="#6366F1" stroke-width="2.5" stroke-dasharray="5 3"/>
      <polygon points="423,99 416,108 427,110" fill="#6366F1"/>
      <!-- Box 3: Ones -->
      <rect x="412" y="34" width="134" height="32" rx="8" fill="#D1FAE5" stroke="#10B981" stroke-width="2"/>
      <text x="479" y="55" text-anchor="middle" font-size="18" font-weight="900" fill="#065F46">6</text>
      <rect x="412" y="72" width="134" height="106" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
      <text x="479" y="102" text-anchor="middle" font-size="22" font-weight="900" fill="#1E293B"><tspan fill="#3730A3">2</tspan>5</text>
      <text x="479" y="126" text-anchor="middle" font-size="16" font-weight="800" fill="#9F1239">− 24</text>
      <line x1="434" y1="134" x2="524" y2="134" stroke="#9F1239" stroke-width="2"/>
      <rect x="454" y="141" width="50" height="27" rx="6" fill="#E0E7FF" stroke="#6366F1" stroke-width="1.5"/>
      <text x="479" y="160" text-anchor="middle" font-size="16" font-weight="900" fill="#3730A3">r = 1</text>
      <!-- Fractional Remainder Result Card -->
      <rect x="562" y="52" width="102" height="126" rx="12" fill="#D1FAE5" stroke="#10B981" stroke-width="2.5"/>
      <text x="613" y="78" text-anchor="middle" font-size="10" font-weight="900" fill="#065F46">ANSWER</text>
      <text x="613" y="114" text-anchor="middle" font-size="28" font-weight="900" fill="#065F46">36</text>
      <text x="613" y="143" text-anchor="middle" font-size="20" font-weight="900" fill="#3730A3">1/4</text>
      <text x="613" y="166" text-anchor="middle" font-size="9.5" font-weight="800" fill="#065F46">r &lt; d (1 &lt; 4 ✓)</text>
      <!-- Bottom labels -->
      <text x="175" y="206" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">Hundreds Box</text>
      <text x="327" y="206" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">Tens Box</text>
      <text x="479" y="206" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">Ones Box</text>
      <text x="613" y="206" text-anchor="middle" font-size="11.5" font-weight="800" fill="#3730A3">q + r/d</text>
    </svg>`,
    stepsEn: [
      'Write one digit of the dividend inside each box (1 | 4 | 5).',
      'Divide, multiply, subtract inside the box (4 fits into 14 three times: 3 × 4 = 12, leftover 2).',
      'Carry the indigo leftover up to the front of the next box (2 joins 5 to make 25).',
      'Check that remainder < divisor (1 < 4 ✓). Write remainder as fraction r/d: 36 1/4!',
    ],
    stepsEs: [
      'Escriba un dígito del dividendo dentro de cada caja (1 | 4 | 5).',
      'Divida, multiplique y reste dentro de la caja (4 cabe 3 veces en 14: 3 × 4 = 12, sobran 2).',
      'Suba el residuo a la izquierda de la siguiente caja (2 junto al 5 forma 25).',
      'Compruebe que residuo < divisor (1 < 4 ✓). Escriba el residuo como fracción r/d: 36 1/4.',
    ],
    familyQuestionsEn: [
      'What does the fractional remainder 1/4 mean if 4 friends share 145 cookies?',
      'Check with multiplication: does (36 × 4) + 1 equal 145?',
    ],
    familyQuestionsEs: [
      '¿Qué significa el residuo 1/4 si 4 amigos comparten 145 galletas?',
      'Compruebe multiplicando: ¿(36 × 4) + 1 es igual a 145?',
    ],
  },
  {
    id: 'fractions-equivalent-unlike',
    chartNumber: 4,
    gradeLabel: 'Grades 3–5',
    gradePillClass: 'pill-g4',
    titleEn: 'Equivalent & Unlike Fractions Strip Model',
    titleEs: 'Fracciones equivalentes y con distinto denominador',
    standard: '3.NF.A.3, 4.NF.A.1, 5.NF.A.1',
    studioPath: '/unit-6/unlike-fractions?mode=demo',
    studioLabel: 'Unlike Fractions Studio',
    exampleHeading: 'Find a common denominator to add: 1/2 + 1/3 = 5/6',
    svgDiagram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 232">
      <rect x="0" y="0" width="680" height="232" rx="14" fill="#FAF7F2" stroke="#DFD7CB" stroke-width="2"/>
      <!-- Bar 1: 1/2 -> 3/6 -->
      <text x="26" y="54" font-size="15" font-weight="900" fill="#92400E">1/2 = 3/6</text>
      <rect x="130" y="30" width="480" height="40" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <rect x="130" y="30" width="240" height="40" rx="6" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2.5"/>
      <line x1="210" y1="30" x2="210" y2="70" stroke="#F59E0B" stroke-width="1.5" stroke-dasharray="4 3"/>
      <line x1="290" y1="30" x2="290" y2="70" stroke="#F59E0B" stroke-width="1.5" stroke-dasharray="4 3"/>
      <line x1="450" y1="30" x2="450" y2="70" stroke="#CBD5E1" stroke-width="1.5" stroke-dasharray="4 3"/>
      <line x1="530" y1="30" x2="530" y2="70" stroke="#CBD5E1" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="170" y="55" text-anchor="middle" font-size="12" font-weight="800" fill="#92400E">1/6</text>
      <text x="250" y="55" text-anchor="middle" font-size="12" font-weight="800" fill="#92400E">1/6</text>
      <text x="330" y="55" text-anchor="middle" font-size="12" font-weight="800" fill="#92400E">1/6</text>
      <!-- Bar 2: 1/3 -> 2/6 -->
      <text x="26" y="114" font-size="15" font-weight="900" fill="#3730A3">1/3 = 2/6</text>
      <rect x="130" y="90" width="480" height="40" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <rect x="130" y="90" width="160" height="40" rx="6" fill="#E0E7FF" stroke="#6366F1" stroke-width="2.5"/>
      <line x1="210" y1="90" x2="210" y2="130" stroke="#6366F1" stroke-width="1.5" stroke-dasharray="4 3"/>
      <line x1="370" y1="90" x2="370" y2="130" stroke="#CBD5E1" stroke-width="1.5" stroke-dasharray="4 3"/>
      <line x1="450" y1="90" x2="450" y2="130" stroke="#CBD5E1" stroke-width="1.5" stroke-dasharray="4 3"/>
      <line x1="530" y1="90" x2="530" y2="130" stroke="#CBD5E1" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="170" y="115" text-anchor="middle" font-size="12" font-weight="800" fill="#3730A3">1/6</text>
      <text x="250" y="115" text-anchor="middle" font-size="12" font-weight="800" fill="#3730A3">1/6</text>
      <!-- Plus Divider -->
      <line x1="26" y1="146" x2="610" y2="146" stroke="#0F766E" stroke-width="2.5"/>
      <!-- Bar 3: Sum 5/6 -->
      <text x="26" y="184" font-size="16" font-weight="900" fill="#065F46">SUM: 5/6</text>
      <rect x="130" y="160" width="480" height="44" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <rect x="130" y="160" width="240" height="44" rx="6" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
      <rect x="370" y="160" width="160" height="44" rx="6" fill="#E0E7FF" stroke="#6366F1" stroke-width="2"/>
      <line x1="210" y1="160" x2="210" y2="204" stroke="#92400E" stroke-width="1.5"/>
      <line x1="290" y1="160" x2="290" y2="204" stroke="#92400E" stroke-width="1.5"/>
      <line x1="450" y1="160" x2="450" y2="204" stroke="#3730A3" stroke-width="1.5"/>
      <text x="170" y="187" text-anchor="middle" font-size="12" font-weight="800" fill="#92400E">1/6</text>
      <text x="250" y="187" text-anchor="middle" font-size="12" font-weight="800" fill="#92400E">1/6</text>
      <text x="330" y="187" text-anchor="middle" font-size="12" font-weight="800" fill="#92400E">1/6</text>
      <text x="410" y="187" text-anchor="middle" font-size="12" font-weight="800" fill="#3730A3">1/6</text>
      <text x="490" y="187" text-anchor="middle" font-size="12" font-weight="800" fill="#3730A3">1/6</text>
      <text x="570" y="187" text-anchor="middle" font-size="11" font-weight="700" fill="#64748B">empty</text>
      <text x="370" y="222" text-anchor="middle" font-size="12" font-weight="800" fill="#065F46">Same-size pieces add cleanly: 3/6 + 2/6 = 5/6 (NOT 2/5!)</text>
    </svg>`,
    stepsEn: [
      'Before adding or subtracting, check if the denominators (piece sizes) match.',
      'Find a common denominator (for 2 and 3, use 6 because both divide evenly into 6).',
      'Rename both fractions using equivalent strips: 1/2 = 3/6 and 1/3 = 2/6.',
      'Add only the numerators (3 + 2 = 5) and keep the shared unit size (sixths): 5/6.',
    ],
    stepsEs: [
      'Antes de sumar o restar, revise si los denominadores (tamaño de las piezas) coinciden.',
      'Busque un denominador común (para 2 y 3, use 6 porque ambos caben exacto en 6).',
      'Convierta ambas fracciones a tiras equivalentes: 1/2 = 3/6 y 1/3 = 2/6.',
      'Sume solo los numeradores (3 + 2 = 5) y conserve el tamaño común (sextos): 5/6.',
    ],
    familyQuestionsEn: [
      'Why is 2/5 NOT a reasonable answer for 1/2 + 1/3? (Hint: 2/5 is smaller than 1/2!)',
      'How can you tell from the bottom strip how much more is needed to make 1 whole?',
    ],
    familyQuestionsEs: [
      '¿Por qué 2/5 NO es una respuesta razonable para 1/2 + 1/3? (Pista: ¡2/5 es menor que 1/2!)',
      '¿Cómo puedes ver en la barra inferior cuánto falta para llegar a 1 entero?',
    ],
  },
  {
    id: 'decimal-place-value-volume',
    chartNumber: 5,
    gradeLabel: 'Grade 5',
    gradePillClass: 'pill-g5',
    titleEn: 'Decimal Place Value (×10 / ÷10) & Prism Volume',
    titleEs: 'Valor posicional decimal (×10 / ÷10) y volumen',
    standard: '5.NBT.A.1–3, 5.MD.C.3–5',
    studioPath: '/decimals/place-value?mode=demo',
    studioLabel: 'Decimal Place Value',
    exampleHeading: 'Digits shift across the decimal point · Volume counts 3D layers',
    svgDiagram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 236">
      <rect x="0" y="0" width="680" height="236" rx="14" fill="#FAF7F2" stroke="#DFD7CB" stroke-width="2"/>
      <!-- LEFT: Place Value Shift Table -->
      <text x="210" y="26" text-anchor="middle" font-size="13.5" font-weight="900" fill="#0F766E">DECIMAL PLACE-VALUE SHIFT (4.67 × 10)</text>
      <!-- Headers -->
      <rect x="24" y="42" width="84" height="32" rx="6" fill="#EEF2F6" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="66" y="62" text-anchor="middle" font-size="11.5" font-weight="900" fill="#1E293B">Tens (10)</text>
      <rect x="112" y="42" width="84" height="32" rx="6" fill="#EEF2F6" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="154" y="62" text-anchor="middle" font-size="11.5" font-weight="900" fill="#1E293B">Ones (1)</text>
      <circle cx="204" cy="58" r="4.5" fill="#0F172A"/>
      <rect x="212" y="42" width="84" height="32" rx="6" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5"/>
      <text x="254" y="62" text-anchor="middle" font-size="11" font-weight="900" fill="#92400E">Tenths (0.1)</text>
      <rect x="300" y="42" width="94" height="32" rx="6" fill="#D1FAE5" stroke="#10B981" stroke-width="1.5"/>
      <text x="347" y="62" text-anchor="middle" font-size="10.5" font-weight="900" fill="#065F46">Hundredths</text>
      <!-- Row 1: 4.67 -->
      <rect x="24" y="82" width="84" height="44" rx="8" fill="#FFFFFF" stroke="#DFD7CB" stroke-width="1.5"/>
      <rect x="112" y="82" width="84" height="44" rx="8" fill="#FFFFFF" stroke="#DFD7CB" stroke-width="1.5"/>
      <text x="154" y="112" text-anchor="middle" font-size="24" font-weight="900" fill="#1E293B">4</text>
      <circle cx="204" cy="116" r="4.5" fill="#0F172A"/>
      <rect x="212" y="82" width="84" height="44" rx="8" fill="#FFFFFF" stroke="#DFD7CB" stroke-width="1.5"/>
      <text x="254" y="112" text-anchor="middle" font-size="24" font-weight="900" fill="#92400E">6</text>
      <rect x="300" y="82" width="94" height="44" rx="8" fill="#FFFFFF" stroke="#DFD7CB" stroke-width="1.5"/>
      <text x="347" y="112" text-anchor="middle" font-size="24" font-weight="900" fill="#065F46">7</text>
      <!-- Shift arrow banner -->
      <rect x="74" y="133" width="270" height="22" rx="99" fill="#E0E7FF" stroke="#6366F1" stroke-width="1.5"/>
      <text x="209" y="148" text-anchor="middle" font-size="11" font-weight="900" fill="#3730A3">← Digits shift 1 place LEFT for ×10</text>
      <!-- Row 2: 46.7 -->
      <rect x="24" y="162" width="84" height="44" rx="8" fill="#EEF2F6" stroke="#CBD5E1" stroke-width="2"/>
      <text x="66" y="192" text-anchor="middle" font-size="24" font-weight="900" fill="#1E293B">4</text>
      <rect x="112" y="162" width="84" height="44" rx="8" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
      <text x="154" y="192" text-anchor="middle" font-size="24" font-weight="900" fill="#92400E">6</text>
      <circle cx="204" cy="196" r="4.5" fill="#0F172A"/>
      <rect x="212" y="162" width="84" height="44" rx="8" fill="#D1FAE5" stroke="#10B981" stroke-width="2"/>
      <text x="254" y="192" text-anchor="middle" font-size="24" font-weight="900" fill="#065F46">7</text>
      <rect x="300" y="162" width="94" height="44" rx="8" fill="#FFFFFF" stroke="#DFD7CB" stroke-width="1.5"/>
      <text x="347" y="192" text-anchor="middle" font-size="22" font-weight="800" fill="#94A3B8">0</text>
      <text x="209" y="224" text-anchor="middle" font-size="11.5" font-weight="800" fill="#475569">÷10 shifts every digit 1 place RIGHT (46.7 ÷ 10 = 4.67)</text>
      <!-- Vertical Divider -->
      <line x1="414" y1="20" x2="414" y2="222" stroke="#DFD7CB" stroke-width="2" stroke-dasharray="6 4"/>
      <!-- RIGHT: Isometric 3x2x4 Volume Prism -->
      <text x="546" y="26" text-anchor="middle" font-size="13.5" font-weight="900" fill="#0F766E">VOLUME BY LAYERS (3 × 2 × 4)</text>
      <!-- Simple clean layered 3D box -->
      <!-- Front face: 4 layers tall, 3 cols wide -->
      <g transform="translate(468, 56)">
        <!-- Top face -->
        <polygon points="0,30 40,0 142,0 102,30" fill="#FEF3C7" stroke="#92400E" stroke-width="2"/>
        <!-- Side face -->
        <polygon points="102,30 142,0 142,104 102,134" fill="#E0E7FF" stroke="#3730A3" stroke-width="2"/>
        <!-- Front face -->
        <rect x="0" y="30" width="102" height="104" fill="#D1FAE5" stroke="#065F46" stroke-width="2"/>
        <!-- Layer horizontal lines -->
        <line x1="0" y1="56" x2="102" y2="56" stroke="#065F46" stroke-width="1.4"/>
        <line x1="0" y1="82" x2="102" y2="82" stroke="#065F46" stroke-width="1.4"/>
        <line x1="0" y1="108" x2="102" y2="108" stroke="#065F46" stroke-width="1.4"/>
        <line x1="102" y1="56" x2="142" y2="26" stroke="#3730A3" stroke-width="1.4"/>
        <line x1="102" y1="82" x2="142" y2="52" stroke="#3730A3" stroke-width="1.4"/>
        <line x1="102" y1="108" x2="142" y2="78" stroke="#3730A3" stroke-width="1.4"/>
        <!-- Col vertical lines -->
        <line x1="34" y1="30" x2="34" y2="134" stroke="#065F46" stroke-width="1.4"/>
        <line x1="68" y1="30" x2="68" y2="134" stroke="#065F46" stroke-width="1.4"/>
        <line x1="34" y1="30" x2="74" y2="0" stroke="#92400E" stroke-width="1.4"/>
        <line x1="68" y1="30" x2="108" y2="0" stroke="#92400E" stroke-width="1.4"/>
        <!-- Depth split line -->
        <line x1="20" y1="15" x2="122" y2="15" stroke="#92400E" stroke-width="1.4"/>
        <line x1="122" y1="15" x2="122" y2="119" stroke="#3730A3" stroke-width="1.4"/>
        <!-- Dimension Labels -->
        <text x="51" y="150" text-anchor="middle" font-size="12" font-weight="900" fill="#065F46">length = 3</text>
        <text x="-10" y="88" text-anchor="end" font-size="11.5" font-weight="900" fill="#0F172A">4 layers</text>
        <text x="150" y="96" font-size="11" font-weight="900" fill="#3730A3">w = 2</text>
      </g>
      <text x="546" y="224" text-anchor="middle" font-size="12" font-weight="800" fill="#0F172A">Base (3 × 2 = 6) × 4 layers = 24 cu units</text>
    </svg>`,
    stepsEn: [
      'Decimals: The decimal point stays fixed — the digits shift left (×10) or right (÷10).',
      'To multiply by 100, shift every digit 2 places left; annex a zero when a place is empty.',
      'Volume: Count how many unit cubes fill the bottom layer first (Base = length × width).',
      'Multiply the bottom layer by the number of stacked layers (V = B × h = l × w × h).',
    ],
    stepsEs: [
      'Decimales: El punto decimal no se mueve — los dígitos se desplazan a la izquierda (×10) o derecha (÷10).',
      'Para multiplicar por 100, mueva cada dígito 2 lugares a la izquierda y agregue cero si falta.',
      'Volumen: Cuente primero cuántos cubos unitarios caben en la capa base (B = largo × ancho).',
      'Multiplique la capa base por la cantidad de capas apiladas (V = B × h = l × a × h).',
    ],
    familyQuestionsEn: [
      'If a prism has 6 cubes in 1 layer and 4 layers, how many cubes fill the whole box?',
      'Which digit is worth 10 times as much in 46.7 compared to 4.67?',
    ],
    familyQuestionsEs: [
      'Si un prisma tiene 6 cubos en 1 capa y 4 capas, ¿cuántos cubos llenan toda la caja?',
      '¿Qué dígito vale 10 veces más en 46.7 que en 4.67?',
    ],
  },
];
