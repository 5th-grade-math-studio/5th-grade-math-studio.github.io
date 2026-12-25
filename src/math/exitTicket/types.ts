export type ExitTicketGrade = 0 | 1 | 2 | 3 | 4 | 5;

export type ExitTicketTopic =
  | 'gk-mixed'
  | 'gk-unit-1'
  | 'gk-unit-2'
  | 'gk-unit-3'
  | 'gk-unit-4'
  | 'gk-unit-5'
  | 'gk-unit-6'
  | 'gk-unit-7'
  | 'g1-mixed'
  | 'g1-unit-1'
  | 'g1-unit-2'
  | 'g1-unit-3'
  | 'g1-unit-4'
  | 'g1-unit-5'
  | 'g1-unit-6'
  | 'g1-unit-7'
  | 'g2-mixed'
  | 'g2-unit-1'
  | 'g2-unit-2'
  | 'g2-unit-3'
  | 'g2-unit-4'
  | 'g2-unit-5'
  | 'g2-unit-6'
  | 'g2-unit-7'
  | 'g3-mixed'
  | 'g3-unit-1'
  | 'g3-unit-2'
  | 'g3-unit-3'
  | 'g3-unit-4'
  | 'g3-unit-5'
  | 'g3-unit-6'
  | 'g3-unit-7'
  | 'g4-mixed'
  | 'g4-unit-1'
  | 'g4-unit-2'
  | 'g4-unit-3'
  | 'g4-unit-4'
  | 'g4-unit-5'
  | 'g4-unit-6'
  | 'g4-unit-7'
  | 'unit-1'
  | 'unit-2'
  | 'unit-3'
  | 'unit-4'
  | 'unit-5'
  | 'unit-6'
  | 'unit-7'
  | 'mixed';

export interface ExitTicketTopicMeta {
  id: ExitTicketTopic;
  grade: ExitTicketGrade;
  label: string;
  shortLabel: string;
  standards: string;
}

export type SingleExitTicketTopic = Exclude<ExitTicketTopic, 'mixed' | 'gk-mixed' | 'g1-mixed' | 'g2-mixed' | 'g3-mixed' | 'g4-mixed'>;

export type ExitTicketInputKind = 'number' | 'decimal' | 'fraction' | 'pair' | 'time' | 'choice';

export interface ExitTicketQuestion {
  id: string;
  unitLabel: string;
  standard: string;
  prompt: string;
  hint: string;
  inputKind: ExitTicketInputKind;
  placeholder?: string;
  choices?: string[];
  expectedDisplay: string;
  checkAnswer: (raw: string) => { ok: boolean; feedback: string };
}
