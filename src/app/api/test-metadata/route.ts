import { NextResponse } from 'next/server';
import { resolveMetadata } from '@/lib/metadataResolver';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id') || '1399'; // Game of Thrones as default
  const type = (searchParams.get('type') || 'tv') as 'movie' | 'tv';

  try {
    const startTime = Date.now();
    const result = await resolveMetadata(id, type);
    const duration = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      durationMs: duration,
      source: result?.source,
      hasTMDB: !!result?.tmdb,
      hasOMDb: !!result?.omdb,
      hasTVMaze: !!result?.tvmaze,
      mergedAt: result?.mergedAt,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
