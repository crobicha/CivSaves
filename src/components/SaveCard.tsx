import Link from 'next/link';
import { CIV_NAMES, LEADER_NAMES, DIFFICULTY_NAMES, SPEED_NAMES } from '@/lib/civ5parser';
import type { Save } from '@/types';

const DIFF_COLORS: Record<string, string> = {
  HANDICAP_DEITY:    'text-red-400',
  HANDICAP_IMMORTAL: 'text-orange-400',
  HANDICAP_EMPEROR:  'text-yellow-400',
  HANDICAP_KING:     'text-gold',
  HANDICAP_PRINCE:   'text-teal-400',
};

function Stars({ avg, count }: { avg: number | null; count: number }) {
  const filled = Math.round(avg ?? 0);
  return (
    <span className="flex items-center gap-1 text-xs text-parch/40">
      {[1,2,3,4,5].map(i => (
        <span key={i} className={i <= filled ? 'text-gold' : 'text-parch/20'}>★</span>
      ))}
      {count > 0 && <span className="ml-1">({count})</span>}
    </span>
  );
}

export function SaveCard({ save }: { save: Save }) {
  const civ    = save.civilization ? (CIV_NAMES[save.civilization]    ?? save.civilization.replace('CIVILIZATION_','')) : '?';
  const leader = save.leader       ? (LEADER_NAMES[save.leader]       ?? save.leader.replace('LEADER_',''))             : '?';
  const diff   = save.difficulty   ? (DIFFICULTY_NAMES[save.difficulty] ?? save.difficulty)                              : '?';
  const speed  = save.gameSpeed    ? (SPEED_NAMES[save.gameSpeed]     ?? save.gameSpeed)                                 : '?';
  const diffColor = save.difficulty ? (DIFF_COLORS[save.difficulty] ?? 'text-parch/60') : 'text-parch/60';

  const href = `/saves/${save.slug ?? save.id}`;

  return (
    <Link href={href}
          className="panel panel-hover block p-4 group transition-all duration-150">

      {/* Top row: civ + difficulty */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <div className="font-display font-semibold text-parch text-base group-hover:text-gold-light transition-colors leading-tight">
            {civ}
          </div>
          <div className="text-parch/50 text-sm font-body italic">{leader}</div>
        </div>
        <span className={`font-display text-xs font-semibold uppercase tracking-wider flex-shrink-0 ${diffColor}`}>
          {diff}
        </span>
      </div>

      {/* Map / speed pills */}
      <div className="flex gap-1.5 flex-wrap mb-3">
        {save.mapType && (
          <span className="tag tag-opt">{save.mapType}</span>
        )}
        <span className="tag tag-opt">{speed}</span>
        {(save.aiCivs as string[]).length > 0 && (
          <span className="tag tag-civ">{(save.aiCivs as string[]).length} civs</span>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gold/10">
        <div className="flex items-center gap-2">
          <Stars avg={save.avgRating ?? null} count={save.ratingCount ?? 0} />
          {(save.commentCount ?? 0) > 0 && (
            <span className="text-xs text-parch/30">
              💬 {save.commentCount}
            </span>
          )}
        </div>
        <div className="text-xs text-parch/30 font-mono">
          {save.playerName && <span>{save.playerName} · </span>}
          {new Date(save.createdAt).toLocaleDateString()}
        </div>
      </div>

    </Link>
  );
}
