import { z } from 'zod';
import { localDateSchema } from '../schema';

export interface ParsedTopicRow {
  line: number;
  topic: string;
  subtopic: string | null;
  target_date: string | null;
  est_hours: number | null;
}

export interface CsvTopicError {
  line: number;
  message: string;
}

export interface CsvTopicParseResult {
  rows: ParsedTopicRow[];
  errors: CsvTopicError[];
}

const csvRowSchema = z.object({
  topic: z.string().trim().min(1, 'Topic name is required').max(160),
  subtopic: z.string().trim().max(160).nullable(),
  target_date: localDateSchema.nullable(),
  est_hours: z.number().min(0, 'Hours must be >= 0').max(10000).nullable(),
});

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Parses CSV lines with columns: topic,subtopic,target_date,hours
 */
export function parseTopicsCsv(csvText: string): CsvTopicParseResult {
  const rawLines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const rows: ParsedTopicRow[] = [];
  const errors: CsvTopicError[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const lineNum = i + 1;
    const rawLine = rawLines[i] ?? '';
    const cols = splitCsvLine(rawLine);

    if (
      i === 0 &&
      (cols[0] ?? '').toLowerCase() === 'topic' &&
      (cols[1] ?? '').toLowerCase() === 'subtopic'
    ) {
      continue;
    }

    const topicRaw = cols[0] ?? '';
    const subtopicRaw = cols[1] ?? '';
    const dateRaw = cols[2] ?? '';
    const hoursRaw = cols[3] ?? '';

    let parsedHours: number | null = null;
    if (hoursRaw.length > 0) {
      const n = Number(hoursRaw);
      if (!Number.isFinite(n)) {
        errors.push({ line: lineNum, message: `Invalid hours "${hoursRaw}"` });
        continue;
      }
      parsedHours = n;
    }

    const result = csvRowSchema.safeParse({
      topic: topicRaw,
      subtopic: subtopicRaw.length > 0 ? subtopicRaw : null,
      target_date: dateRaw.length > 0 ? dateRaw : null,
      est_hours: parsedHours,
    });

    if (!result.success) {
      const firstIssue = result.error.issues[0];
      errors.push({
        line: lineNum,
        message: firstIssue?.message ?? 'Invalid row',
      });
      continue;
    }

    rows.push({
      line: lineNum,
      ...result.data,
    });
  }

  return { rows, errors };
}
