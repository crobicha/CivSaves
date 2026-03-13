import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { parseCiv5Save } from '@/lib/civ5parser';
import { uploadSaveFile } from '@/lib/storage';
import { createSave, listSaves, generateSlug } from '@/lib/queries';
import type { ApiError, SaveFilters } from '@/types';

// ─── GET /api/saves — list / search / filter ──────────────────────────────────

const filtersSchema = z.object({
  civilization: z.string().optional(),
  difficulty:   z.string().optional(),
  gameSpeed:    z.string().optional(),
  mapType:      z.string().optional(),
  aiCiv:        z.string().optional(),
  search:       z.string().max(100).optional(),
  page:         z.coerce.number().int().min(1).default(1),
  sort:         z.enum(['newest', 'oldest', 'rating', 'views']).default('newest'),
});

export async function GET(req: NextRequest) {
  const params = Object.fromEntries(req.nextUrl.searchParams);
  const parsed = filtersSchema.safeParse(params);

  if (!parsed.success) {
    return NextResponse.json<ApiError>({ error: 'Invalid filters', details: parsed.error.flatten() }, { status: 400 });
  }

  const result = await listSaves(parsed.data as SaveFilters);
  return NextResponse.json(result);
}

// ─── POST /api/saves — upload a new save file ─────────────────────────────────

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB — Civ5 saves are typically < 1 MB

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json<ApiError>({ error: 'Authentication required' }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json<ApiError>({ error: 'Invalid multipart form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json<ApiError>({ error: 'No file provided' }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json<ApiError>({ error: 'File too large (max 20 MB)' }, { status: 413 });
  }
  if (!file.name.match(/\.Civ5Save$/i)) {
    return NextResponse.json<ApiError>({ error: 'File must be a .Civ5Save' }, { status: 400 });
  }

  // Parse the file in Node — same parser, just with a Buffer
  const arrayBuffer = await file.arrayBuffer();
  let metadata;
  try {
    metadata = parseCiv5Save(arrayBuffer);
  } catch (err) {
    return NextResponse.json<ApiError>(
      { error: 'Could not parse save file', details: String(err) },
      { status: 422 },
    );
  }

  // Upload raw file to object storage
  let fileUrl: string;
  try {
    fileUrl = await uploadSaveFile(
      Buffer.from(arrayBuffer),
      file.name,
      session.user.id,
    );
  } catch (err) {
    console.error('Storage upload failed:', err);
    return NextResponse.json<ApiError>({ error: 'File upload failed' }, { status: 500 });
  }

  const slug = generateSlug({
    civilization: metadata.raw.civilization,
    leader:       metadata.player.leaderKey,
    difficulty:   metadata.raw.difficulty,
    mapType:      metadata.settings.mapType,
    playerName:   metadata.player.name,
  });

  const save = await createSave({
    userId:       session.user.id,
    filename:     file.name,
    fileUrl,
    fileSize:     file.size,
    slug,
    version:      metadata.version || null,
    build:        metadata.build || null,
    playerName:   metadata.player.name || null,
    civilization: metadata.raw.civilization || null,
    leader:       metadata.player.leaderKey || null,
    difficulty:   metadata.raw.difficulty || null,
    gameSpeed:    metadata.raw.gameSpeed || null,
    worldSize:    metadata.raw.worldSize || null,
    mapType:      metadata.settings.mapType || null,
    startEra:     metadata.raw.startEra || null,
    currentEra:   metadata.raw.currentEra || null,
    aiCivs:       metadata.aiCivilizations.map(c => c.key),
    cityStates:   metadata.cityStates.map(c => c.key),
    gameOptions:  metadata.gameOptions.map(o => o.key),
    dlc:          metadata.dlc,
  });

  return NextResponse.json({ save }, { status: 201 });
}
