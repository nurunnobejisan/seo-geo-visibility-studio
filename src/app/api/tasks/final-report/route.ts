import { NextRequest, NextResponse } from 'next/server';
import { FinalSeoGeoPayload } from '@/tasks/final-report/deckBuilder';
import { runFinalReportTask } from '@/tasks/final-report';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const payload = (await req.json()) as FinalSeoGeoPayload;
    if (!payload?.propertyName?.trim()) {
      return NextResponse.json(
        { error: 'Please select a property before generating the Final SEO/GEO Report.' },
        { status: 400 }
      );
    }

    const result = await runFinalReportTask({ payload });

    return new NextResponse(new Uint8Array(result.pptxBuffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="${result.outputFilename}"`,
        'X-Output-Filename': result.outputFilename,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate PowerPoint deck.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
