import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSaveById, deleteSave, incrementViewCount } from '@/lib/queries';
import { deleteSaveFile, getDownloadUrl } from '@/lib/storage';
import type { ApiError } from '@/types';

type Params = { params: { id: string } };

// ─── GET /api/saves/:id ───────────────────────────────────────────────────────

export async function GET(_req: NextRequest, { params }: Params) {
  const save = await getSaveById(params.id);
  if (!save) {
    return NextResponse.json<ApiError>({ error: 'Save not found' }, { status: 404 });
  }

  // Increment view count (fire-and-forget)
  incrementViewCount(params.id).catch(console.error);

  // Attach a short-lived download URL
  const downloadUrl = await getDownloadUrl(save.fileUrl).catch(() => null);

  return NextResponse.json({ save: { ...save, downloadUrl } });
}

// ─── DELETE /api/saves/:id ────────────────────────────────────────────────────

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json<ApiError>({ error: 'Authentication required' }, { status: 401 });
  }

  const save = await getSaveById(params.id);
  if (!save) {
    return NextResponse.json<ApiError>({ error: 'Save not found' }, { status: 404 });
  }

  const deleted = await deleteSave(params.id, session.user.id);
  if (!deleted) {
    return NextResponse.json<ApiError>({ error: 'Forbidden' }, { status: 403 });
  }

  // Clean up object storage
  await deleteSaveFile(save.fileUrl).catch(console.error);

  return new NextResponse(null, { status: 204 });
}
