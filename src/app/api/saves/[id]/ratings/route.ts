import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { upsertRating, getUserRating, getSaveById } from '@/lib/queries';
import type { ApiError } from '@/types';

type Params = { params: { id: string } };

// ─── GET /api/saves/:id/ratings — get current user's rating ──────────────────

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json({ userRating: null });
  }
  const score = await getUserRating(params.id, session.user.id);
  return NextResponse.json({ userRating: score });
}

// ─── POST /api/saves/:id/ratings — upsert a rating ───────────────────────────

const bodySchema = z.object({
  score: z.number().int().min(1).max(5),
});

export async function POST(req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json<ApiError>({ error: 'Authentication required' }, { status: 401 });
  }

  const save = await getSaveById(params.id);
  if (!save) {
    return NextResponse.json<ApiError>({ error: 'Save not found' }, { status: 404 });
  }

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json<ApiError>({ error: 'score must be 1–5' }, { status: 400 });
  }

  const result = await upsertRating({
    saveId: params.id,
    userId: session.user.id,
    score:  parsed.data.score,
  });

  return NextResponse.json(result);
}
