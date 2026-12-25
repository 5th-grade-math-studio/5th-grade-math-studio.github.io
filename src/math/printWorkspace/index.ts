import type { WorksheetVisual } from '../../components/worksheet/types.ts';
import type { PdfWorkspaceSpec } from '../../services/cloudApi.ts';
import type { ExitTicketTopic } from '../exitTicket.ts';
import { getCandidateTopics } from './shared.ts';
import { deriveGKTopicPrintVisual } from './gradeK.ts';
import { deriveG1TopicPrintVisual } from './grade1.ts';
import { deriveG2TopicPrintVisual } from './grade2.ts';
import { deriveG3TopicPrintVisual, g3WorksheetVisualToPdfWorkspace } from './grade3.ts';
import { deriveG4TopicPrintVisual, g4WorksheetVisualToPdfWorkspace } from './grade4.ts';
import {
  deriveG5TopicPrintVisual,
  g5WorksheetVisualToPdfWorkspace,
  parsePatternShownPoints,
} from './grade5.ts';
import { k2WorksheetVisualToPdfWorkspace } from './k2.ts';

export function deriveTopicPrintVisual(
  topic: ExitTicketTopic,
  prompt: string,
  standard?: string
): WorksheetVisual | undefined {
  const candidates = getCandidateTopics(topic, standard);
  for (const cand of candidates) {
    const visual =
      deriveGKTopicPrintVisual(cand, prompt) ??
      deriveG1TopicPrintVisual(cand, prompt) ??
      deriveG2TopicPrintVisual(cand, prompt) ??
      deriveG3TopicPrintVisual(cand, prompt) ??
      deriveG4TopicPrintVisual(cand, prompt) ??
      deriveG5TopicPrintVisual(cand, prompt);
    if (visual) return visual;
  }
  return undefined;
}

export function worksheetVisualToPdfWorkspace(visual: WorksheetVisual): PdfWorkspaceSpec | undefined {
  return (
    k2WorksheetVisualToPdfWorkspace(visual) ??
    g5WorksheetVisualToPdfWorkspace(visual) ??
    g3WorksheetVisualToPdfWorkspace(visual) ??
    g4WorksheetVisualToPdfWorkspace(visual)
  );
}

export function deriveTopicPdfWorkspace(
  topic: ExitTicketTopic,
  prompt: string,
  standard?: string
): PdfWorkspaceSpec | undefined {
  // Handle 5.OA.B.3 pattern prompts exceeding 10: scale maxAxis (<= 20) for PDF vector output
  const candidates = getCandidateTopics(topic, standard);
  if (candidates.includes('unit-7')) {
    const patternPoints = parsePatternShownPoints(prompt);
    if (patternPoints) {
      const maxCoord = Math.max(...patternPoints.flatMap((p) => [p.x, p.y]));
      if (maxCoord > 10 && maxCoord <= 20) {
        return {
          kind: 'coordinate-plane',
          maxAxis: Math.min(20, Math.max(10, maxCoord + 2)),
          connectPolygon: false,
          points: patternPoints.slice(0, 16),
        };
      }
      if (maxCoord > 20) {
        return {
          kind: 'coordinate-plane',
          maxAxis: 10,
          connectPolygon: false,
          points: [],
        };
      }
    }
  }

  const visual = deriveTopicPrintVisual(topic, prompt, standard);
  if (!visual) return undefined;
  return worksheetVisualToPdfWorkspace(visual);
}
