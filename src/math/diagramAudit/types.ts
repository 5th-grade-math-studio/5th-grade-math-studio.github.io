import type { GradeId } from '../../data/curriculum.ts';
import type { PdfWorksheetRequest, PdfWorkspaceSpec } from '../../services/cloudApi.ts';
import type { WorksheetVisual } from '../../components/worksheet/types.ts';

export type AuditSurfaceId =
  | 'unit-worksheet'
  | 'exit-ticket'
  | 'review-packet'
  | 'word-problem-studio'
  | 'store-kit-pdf'
  | 'store-kit-anchor'
  | 'store-kit-manifest'
  | 'server-pdf'
  | 'rendered-jsx';

export type MismatchCategory =
  | 'wrong-model'
  | 'blank-fallback'
  | 'missing-diagram'
  | 'missing-operand'
  | 'value-mismatch'
  | 'pdf-parity-mismatch'
  | 'answer-leak'
  | 'hardcoded-template';

export type MismatchSeverity = 'critical' | 'major';

export interface MismatchFinding {
  id: string;
  surface: AuditSurfaceId;
  generator: string;
  grade: GradeId;
  unitOrTopic: string;
  standard: string;
  seed?: number;
  prompt: string;
  expectedDiagram: string;
  actualDiagram: string;
  actualVisualKind: string;
  category: MismatchCategory;
  severity: MismatchSeverity;
  reason: string;
  suspectedFiles: string[];
}

export interface SurfaceAuditSummary {
  surface: AuditSurfaceId;
  checkedItems: number;
  findingCount: number;
  uniquePromptFindings: number;
  criticalCount: number;
  majorCount: number;
  byCategory: Partial<Record<MismatchCategory, number>>;
}

export interface DiagramAuditReport {
  schemaVersion: '1.0.0';
  totalChecked: number;
  totalFindings: number;
  uniqueFindings: number;
  surfaceSummaries: SurfaceAuditSummary[];
  findings: MismatchFinding[];
}

export interface AuditQuestionInput {
  surface: AuditSurfaceId;
  generator: string;
  grade: GradeId;
  unitOrTopic: string;
  standard: string;
  seed?: number;
  prompt: string;
  choices?: readonly string[];
  expectedDisplay: string;
  printVisual: WorksheetVisual | undefined;
  pdfWorkspace: PdfWorkspaceSpec | undefined;
  suspectedFiles: string[];
  allowUndefinedVisual?: boolean;
}

export interface PdfAuditInputItem {
  surface: AuditSurfaceId;
  generator: string;
  request: PdfWorksheetRequest;
}

export interface PdfAuditOutput {
  checkedRequests: number;
  findings: MismatchFinding[];
}
