import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { getComments, createComment, deleteComment, getSaveById } from '@/lib/queries';
import type { ApiError } from '@/types';

type Params = { params: { id: string } };

// ─── GET /api/saves/:id/comments ─────────────────────────────────────────────

export async function GET(_req: NextRequest, { params }: Params) {
  const comments = await getComments(params.id);
  return NextResponse.json({ comments });
}

// ─── POST /api/saves/:id/comments ────────────────────────────────────────────

const bodySchema = z.object({
  body: z.string().min(1).max(2000),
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
    return NextResponse.json<ApiError>({ error: 'Invalid body', details: parsed.error.flatten() }, { status: 400 });
  }

  const comment = await createComment({
    saveId: params.id,
    userId: session.user.id,
    body:   parsed.data.body,
  });

  return NextResponse.json({ comment }, { status: 201 });
}

// ─── DELETE /api/saves/:id/comments?commentId=xxx ────────────────────────────

export async function DELETE(req: NextRequest, { params: _ }: Params) {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json<ApiError>({ error: 'Authentication required' }, { status: 401 });
  }

  const commentId = req.nextUrl.searchParams.get('commentId');
  if (!commentId) {
    return NextResponse.json<ApiError>({ error: 'commentId required' }, { status: 400 });
  }

  const deleted = await deleteComment(commentId, session.user.id);
  if (!deleted) {
    return NextResponse.json<ApiError>({ error: 'Not found or forbidden' }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}
