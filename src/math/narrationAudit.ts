import { EXIT_TICKET_TOPICS, generateExitTicket } from './exitTicket.ts';
import { getChart120Neighbor, type Chart120Move } from './g1NumbersTo99.ts';
import {
  WARM_UP_ROUTINES,
  getWarmUpPrompts,
  type WarmUpGrade,
  type WarmUpUnitNumber,
} from './warmUp.ts';

export type NarrationIssueKind =
  | 'hedged-alternation'
  | 'placeholder-plural'
  | 'singular-plural-mismatch'
  | 'forbidden-copy';

export interface NarrationFinding {
  kind: NarrationIssueKind;
  rule: string;
  source: string;
  excerpt: string;
}

export interface NarrationAuditReport {
  checked: number;
  findings: NarrationFinding[];
  summaryByRule: Record<string, number>;
}

export interface FalsyZeroFinding {
  file: string;
  line: number;
  pattern: string;
  excerpt: string;
}

interface TextRule {
  id: string;
  kind: NarrationIssueKind;
  regex: RegExp;
  allow?: (match: string, fullText: string) => boolean;
}

const TEXT_RULES: readonly TextRule[] = [
  {
    id: 'hedged-chart120-wrap',
    kind: 'hedged-alternation',
    regex: /to the right,\s*or down to the start|to the left,\s*or up to the end/i,
  },
  {
    id: 'hedged-clock-minutes',
    kind: 'hedged-alternation',
    regex: /\b00 or 30\b/i,
  },
  {
    id: 'hedged-graph-unit',
    kind: 'hedged-alternation',
    regex: /\b(?:symbols or bars|picture symbols or bars|tally marks or picture symbols)\b/i,
  },
  {
    id: 'hedged-simplify',
    kind: 'hedged-alternation',
    regex: /\bsimplify if needed\b/i,
  },
  {
    id: 'placeholder-plural',
    kind: 'placeholder-plural',
    regex:
      /\b(?:place|unit|group|row|col|column|jump|step|digit|counter|apple|pear|layer|ten|one|hundred|side|corner|face|mark|symbol|cube|block)\(s\)/i,
  },
  {
    id: 'singular-plural-noun',
    kind: 'singular-plural-mismatch',
    regex:
      /\b(?<![.+\u2212\d-])1\s+(?:layers|places|groups|rows|cols|columns|sides|corners|faces|jumps|steps|marks|symbols|counters|apples|pears|cubes|blocks|land)\b/i,
    allow: (match) => {
      // Allow hyphenated/ordinal idioms or compound phrasing if any ever arise
      return /\b1\s+land\s+mark\b/i.test(match);
    },
  },
  {
    id: 'singular-plural-units-tens-ones',
    kind: 'singular-plural-mismatch',
    regex:
      /\b(?<![.+\u2212\d-])1\s+(?:units|tens|ones|hundreds)\b(?!\s+(?:digit|place|column|rod|rods|flat|flats|cube|cubes|block|blocks|chart|box|value|bar|frame|grid))/i,
  },
  {
    id: 'forbidden-ai-or-trademark',
    kind: 'forbidden-copy',
    regex: /\b(?:Powered by AI|Gemini|LLM|Amplify)\b/,
  },
  {
    id: 'forbidden-store-link',
    kind: 'forbidden-copy',
    regex: /gumroad\.com|teacherspayteachers\.com/i,
  },
];

export function inspectTextForNarrationIssues(text: string, source: string): NarrationFinding[] {
  const findings: NarrationFinding[] = [];
  if (!text) return findings;

  for (const rule of TEXT_RULES) {
    const match = text.match(rule.regex);
    if (!match) continue;
    if (rule.allow && rule.allow(match[0], text)) continue;
    findings.push({
      kind: rule.kind,
      rule: rule.id,
      source,
      excerpt: text.length > 160 ? `${text.slice(0, 157)}...` : text,
    });
  }
  return findings;
}

const CHART120_SAMPLE_CASES: ReadonlyArray<{ from: number; move: Chart120Move }> = [
  { from: 59, move: '+1' },
  { from: 60, move: '+1' },
  { from: 60, move: '-1' },
  { from: 61, move: '-1' },
  { from: 99, move: '+1' },
  { from: 100, move: '+1' },
  { from: 101, move: '-1' },
  { from: 59, move: '+10' },
  { from: 59, move: '-10' },
];

const AUDIT_SEEDS = [202601, 202602, 202603] as const;

export function runNarrationAudit(): NarrationAuditReport {
  let checked = 0;
  const findings: NarrationFinding[] = [];

  const scan = (text: string | undefined, source: string) => {
    if (!text) return;
    checked += 1;
    findings.push(...inspectTextForNarrationIssues(text, source));
  };

  // 1. Exit Tickets across all K-5 topics and 3 deterministic seeds
  for (const topicMeta of EXIT_TICKET_TOPICS) {
    for (const seed of AUDIT_SEEDS) {
      const questions = generateExitTicket(topicMeta.id, 8, seed);
      for (const q of questions) {
        const src = `exit-ticket:${topicMeta.id}:${seed}:${q.id}`;
        scan(q.prompt, `${src}:prompt`);
        scan(q.hint, `${src}:hint`);
      }
    }
  }

  // 2. Warm-Ups across Grades K-5 × Units 1-7 × all 4 routines
  const grades: readonly WarmUpGrade[] = [0, 1, 2, 3, 4, 5];
  const units: readonly WarmUpUnitNumber[] = [1, 2, 3, 4, 5, 6, 7];
  for (const g of grades) {
    for (const u of units) {
      for (const routine of WARM_UP_ROUTINES) {
        const prompts = getWarmUpPrompts(g, u, routine.id);
        for (const p of prompts) {
          const src = `warm-up:${p.id}`;
          scan(p.headline, `${src}:headline`);
          scan(p.stimulus, `${src}:stimulus`);
          scan(p.revealAnswer, `${src}:revealAnswer`);
          p.talkQuestions.forEach((tq, i) => scan(tq, `${src}:talk${i}`));
          p.revealStrategies.forEach((st, i) => scan(st, `${src}:strategy${i}`));
        }
      }
    }
  }

  // 3. 120-Chart neighbor edge cases
  for (const c of CHART120_SAMPLE_CASES) {
    const res = getChart120Neighbor(c.from, c.move);
    const src = `g1-chart120:${c.from}${c.move}`;
    scan(res.explanation, `${src}:explanation`);
    for (const step of res.steps) {
      scan(step.narration, `${src}:step${step.stepNumber}:narration`);
      scan(step.promptTip, `${src}:step${step.stepNumber}:promptTip`);
    }
  }

  const summaryByRule: Record<string, number> = {};
  for (const f of findings) {
    summaryByRule[f.rule] = (summaryByRule[f.rule] ?? 0) + 1;
  }

  return { checked, findings, summaryByRule };
}

function stripCommentsForScan(source: string): string {
  // Replace comment contents while preserving line numbers
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, (m) => ' '.repeat(m.length));
}

export function scanFalsyZeroGradePatterns(
  sources: Record<string, string>
): FalsyZeroFinding[] {
  const findings: FalsyZeroFinding[] = [];
  const patterns: ReadonlyArray<{ id: string; regex: RegExp }> = [
    { id: 'falsy-if-grade', regex: /\bif\s*\(\s*grade\s*\)/ },
    { id: 'falsy-not-grade', regex: /(?<![\w$.])!\s*grade\b/ },
    { id: 'falsy-ternary-grade', regex: /(?<![\w$.])grade\s*\?(?!\s*\.|\s*:)/ },
    { id: 'g0-template-prefix', regex: /`[^`]*\bg\$\{\s*grade\s*\}-/ },
  ];

  for (const [file, rawContent] of Object.entries(sources)) {
    if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
    if (/\.test\.tsx?$/.test(file)) continue;
    const cleaned = stripCommentsForScan(rawContent);
    const lines = cleaned.split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const windowPrev = lines.slice(Math.max(0, i - 3), i + 1).join('\n');
      for (const p of patterns) {
        if (!p.regex.test(line)) continue;
        if (p.id === 'g0-template-prefix') {
          // Skip internal warm-up ID strings (e.g. `id: \`g${grade}-u...\``) and branches already guarding grade === 0 / grade >= 1
          if (/^\s*id\s*:\s*`g\$\{\s*grade\s*\}-u/.test(line)) continue;
          if (/grade\s*===\s*0|grade\s*>=\s*1/.test(windowPrev)) continue;
        }
        findings.push({
          file,
          line: i + 1,
          pattern: p.id,
          excerpt: line.trim().slice(0, 140),
        });
      }
    }
  }

  return findings;
}
