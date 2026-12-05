import { buildDeliverableFilename } from '../shared/filename';
import { parseAiVisibilityWorkbook } from './parser';
import { AiVisibilitySummary, transformAiVisibility } from './transformer';
import { writeAiVisibilityWorkbook } from './writer';

export interface RunAiVisibilityTaskOptions {
  propertyName: string;
  fileBuffer: Buffer;
  originalFilename: string;
}

export interface RunAiVisibilityTaskResult {
  outputFilename: string;
  xlsxBuffer: Buffer;
  summary: AiVisibilitySummary;
  warnings: string[];
}

export async function runAiVisibilityTask(
  options: RunAiVisibilityTaskOptions
): Promise<RunAiVisibilityTaskResult> {
  if (!options.propertyName?.trim()) {
    throw new Error('Please select a property in the sidebar before uploading an AI Visibility file.');
  }

  const propertyName = options.propertyName.trim();
  const outputFilename = buildDeliverableFilename(propertyName, 'AI Visibility Metrics', 'xlsx');
  const parsed = parseAiVisibilityWorkbook(options.fileBuffer, options.originalFilename, propertyName);
  const summary = transformAiVisibility(propertyName, parsed);
  const xlsxBuffer = await writeAiVisibilityWorkbook(summary, parsed.promptRows);

  return {
    outputFilename,
    xlsxBuffer,
    summary,
    warnings: parsed.warnings,
  };
}
