import { NextRequest, NextResponse } from 'next/server';
import { runAiVisibilityTask } from '@/tasks/ai-visibility';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const propertyName = String(formData.get('propertyName') ?? '').trim();
    const file = formData.get('file');

    if (!propertyName) {
      return NextResponse.json(
        { error: 'Please select a property in the sidebar before uploading an AI Visibility file.' },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const result = await runAiVisibilityTask({
      propertyName,
      fileBuffer: Buffer.from(arrayBuffer),
      originalFilename: file.name,
    });

    return NextResponse.json({
      outputFilename: result.outputFilename,
      summary: result.summary,
      warnings: result.warnings,
      fileBase64: result.xlsxBuffer.toString('base64'),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process AI Visibility file.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
