import { NextRequest, NextResponse } from 'next/server';
import {
  AiVisibilityExtractedTextRequestSchema,
  AiVisibilitySummaryRebuildRequestSchema,
  formatZodError,
} from '@/lib/schemas';
import {
  rebuildAiVisibilityWorkbookFromSummary,
  runAiVisibilityFromExtractedText,
  runAiVisibilityMultiInputTask,
} from '@/tasks/ai-visibility';
import { MediaInputFile } from '@/tasks/ai-visibility/mediaExtractor';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';

    // Mode A: JSON (either verified summary rebuild OR client-extracted PDF/OCR text)
    if (contentType.includes('application/json')) {
      const rawBody: unknown = await req.json();

      const extractedParsed = AiVisibilityExtractedTextRequestSchema.safeParse(rawBody);
      if (extractedParsed.success) {
        const result = await runAiVisibilityFromExtractedText({
          propertyName: extractedParsed.data.propertyName,
          extractedText: extractedParsed.data.extractedText,
          filename: extractedParsed.data.filename || 'document.pdf',
        });
        return NextResponse.json({
          outputFilename: result.outputFilename,
          summary: result.summary,
          warnings: result.warnings,
          extractedTextPreview: result.extractedTextPreview ?? '',
          fileBase64: result.xlsxBuffer.toString('base64'),
        });
      }

      const rebuildParsed = AiVisibilitySummaryRebuildRequestSchema.safeParse(rawBody);
      if (!rebuildParsed.success) {
        return NextResponse.json(
          { error: formatZodError(rebuildParsed.error) },
          { status: 400 }
        );
      }

      const rebuilt = await rebuildAiVisibilityWorkbookFromSummary(rebuildParsed.data.summary);
      return NextResponse.json({
        outputFilename: rebuilt.outputFilename,
        summary: rebuilt.summary,
        warnings: rebuilt.warnings,
        fileBase64: rebuilt.xlsxBuffer.toString('base64'),
      });
    }

    // Mode B: Multipart upload supporting 1 or many files (.xlsx, .csv, .pdf, images)
    const formData = await req.formData();
    const propertyName = String(formData.get('propertyName') ?? '').trim();
    const ocrTexts = formData.getAll('ocrText').map((v) => String(v ?? ''));
    const uploadedEntries = [
      ...formData.getAll('files'),
      ...formData.getAll('file'),
    ].filter((entry): entry is File => entry instanceof File);

    if (!propertyName) {
      return NextResponse.json(
        { error: 'Please select a property in the sidebar before uploading an AI Visibility file.' },
        { status: 400 }
      );
    }

    if (uploadedEntries.length === 0) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
    }

    const mediaFiles: MediaInputFile[] = await Promise.all(
      uploadedEntries.map(async (file, idx) => ({
        buffer: Buffer.from(await file.arrayBuffer()),
        filename: file.name,
        mimeType: file.type || 'application/octet-stream',
        ocrText: ocrTexts[idx] ?? '',
      }))
    );

    const result = await runAiVisibilityMultiInputTask({
      propertyName,
      files: mediaFiles,
    });

    return NextResponse.json({
      outputFilename: result.outputFilename,
      summary: result.summary,
      warnings: result.warnings,
      extractedTextPreview: result.extractedTextPreview ?? '',
      fileBase64: result.xlsxBuffer.toString('base64'),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process AI Visibility file.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
