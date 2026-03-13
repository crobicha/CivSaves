import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { auth } from '@/lib/auth';;
import { getSaveBySlug, getComments, getUserRating } from '@/lib/queries';
import { CIV_NAMES, LEADER_NAMES, DIFFICULTY_NAMES, SPEED_NAMES, SIZE_NAMES, ERA_NAMES, OPTION_NAMES, prettifyCityState } from '@/lib/civ5parser';
import { CommentThread } from '@/components/CommentThread';
import { StarRating } from '@/components/StarRating';
import { getDownloadUrl } from '@/lib/storage';

type Params = { params: { id: string } };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const save = await getSaveBySlug(params.id);
  if (!save) return { title: 'Save not found' };
  const civ = save.civilization ? (CIV_NAMES[save.civilization] ?? save.civilization) : 'Unknown';
  const diff = save.difficulty ? (DIFFICULTY_NAMES[save.difficulty] ?? save.difficulty) : '';
  return {
    title: `${civ} · ${diff} — ${save.playerName ?? save.filename}`,
    description: `Civ V save: ${civ} on ${save.mapType ?? 'unknown map'}, ${diff} difficulty`,
  };
}

export default async function SavePage({ params }: Params) {
  const [save, session] = await Promise.all([getSaveBySlug(params.id), auth()]);
  if (!save) notFound();

  const [comments, userRating, downloadUrl] = await Promise.all([
    getComments(save.id),
    session?.user?.id ? getUserRating(save.id, session.user.id) : null,
    getDownloadUrl(save.fileUrl).catch(() => null),
  ]);

  const civ     = save.civilization ? (CIV_NAMES[save.civilization]    ?? save.civilization) : '—';
  const leader  = save.leader       ? (LEADER_NAMES[save.leader]       ?? save.leader)       : '—';
  const diff    = save.difficulty   ? (DIFFICULTY_NAMES[save.difficulty] ?? save.difficulty)  : '—';
  const speed   = save.gameSpeed    ? (SPEED_NAMES[save.gameSpeed]     ?? save.gameSpeed)     : '—';
  const size    = save.worldSize    ? (SIZE_NAMES[save.worldSize]      ?? save.worldSize)     : '—';
  const sEra    = save.startEra     ? (ERA_NAMES[save.startEra]        ?? save.startEra)      : '—';
  const cEra    = save.currentEra   ? (ERA_NAMES[save.currentEra]      ?? save.currentEra)    : '—';

  return (
    <div className="max-w-4xl mx-auto">

      {/* ── Hero ── */}
      <div className="mb-8 pb-6 border-b border-gold/20">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-display text-3xl font-bold text-gold-light leading-tight">
              {leader} · {civ}
            </h1>
            <p className="mt-1 text-parch/50 text-sm font-mono">
              {save.filename} &nbsp;·&nbsp; uploaded by {save.userName ?? 'anonymous'}
              &nbsp;·&nbsp; {new Date(save.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <div className="flex gap-3 items-center flex-shrink-0">
            {downloadUrl && (
              <a href={downloadUrl}
                 className="px-4 py-2 border border-gold/40 text-gold font-display text-xs uppercase tracking-widest hover:bg-gold/10 transition-colors rounded-sm">
                ↓ Download
              </a>
            )}
          </div>
        </div>

        {/* Aggregate rating */}
        <div className="mt-4">
          <StarRating
            saveId={save.id}
            initialAvg={save.avgRating ?? null}
            initialCount={save.ratingCount ?? 0}
            userRating={userRating}
            isLoggedIn={!!session?.user}
          />
        </div>
      </div>

      {/* ── Two-column layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left: metadata */}
        <div className="lg:col-span-1 space-y-4">

          <section className="panel p-4">
            <h2 className="font-display text-xs uppercase tracking-widest text-gold mb-3">Settings</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {[
                ['Difficulty', diff],
                ['Speed',      speed],
                ['Map',        save.mapType ?? '—'],
                ['Size',       size],
                ['Start Era',  sEra],
                ['Current Era', cEra],
              ].map(([label, val]) => (
                <div key={label}>
                  <dt className="text-parch/40 text-xs">{label}</dt>
                  <dd className="text-parch font-medium">{val}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="panel p-4">
            <h2 className="font-display text-xs uppercase tracking-widest text-gold mb-3">Stats</h2>
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-parch/40">Views</dt>
                <dd>{save.viewCount.toLocaleString()}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-parch/40">Comments</dt>
                <dd>{save.commentCount ?? 0}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-parch/40">Version</dt>
                <dd className="font-mono text-xs">{save.version ?? '—'}</dd>
              </div>
            </dl>
          </section>

          {save.dlc.length > 0 && (
            <section className="panel p-4">
              <h2 className="font-display text-xs uppercase tracking-widest text-gold mb-3">DLC</h2>
              <div className="flex flex-wrap gap-1.5">
                {save.dlc.map(d => (
                  <span key={d} className="tag tag-dlc">{d}</span>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right: opponents, city states, options */}
        <div className="lg:col-span-2 space-y-4">

          {save.aiCivs.length > 0 && (
            <section className="panel p-4">
              <h2 className="font-display text-xs uppercase tracking-widest text-gold mb-3">
                AI Civilizations ({save.aiCivs.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(save.aiCivs as string[]).map(k => (
                  <span key={k} className="tag tag-civ">
                    {CIV_NAMES[k] ?? k.replace('CIVILIZATION_', '')}
                  </span>
                ))}
              </div>
            </section>
          )}

          {save.cityStates.length > 0 && (
            <section className="panel p-4">
              <h2 className="font-display text-xs uppercase tracking-widest text-gold mb-3">
                City States ({save.cityStates.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(save.cityStates as string[]).map(k => (
                  <span key={k} className="tag tag-city">{prettifyCityState(k)}</span>
                ))}
              </div>
            </section>
          )}

          {save.gameOptions.length > 0 && (
            <section className="panel p-4">
              <h2 className="font-display text-xs uppercase tracking-widest text-gold mb-3">Game Options</h2>
              <div className="flex flex-wrap gap-1.5">
                {(save.gameOptions as string[]).map(k => (
                  <span key={k} className="tag tag-opt">
                    {OPTION_NAMES[k] ?? k.replace('GAMEOPTION_', '').replace(/_/g,' ').toLowerCase()}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Comments */}
          <CommentThread
            saveId={save.id}
            initialComments={comments}
            isLoggedIn={!!session?.user}
            currentUserId={session?.user?.id}
          />
        </div>
      </div>
    </div>
  );
}
