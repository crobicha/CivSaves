'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { CIV_NAMES, DIFFICULTY_NAMES, SPEED_NAMES } from '@/lib/civ5parser';
import type { SaveFilters } from '@/types';

const CIVS      = Object.entries(CIV_NAMES).sort((a, b) => a[1].localeCompare(b[1]));
const DIFFS     = Object.entries(DIFFICULTY_NAMES);
const SPEEDS    = Object.entries(SPEED_NAMES);
const MAP_TYPES = ['Pangaea', 'Continents', 'Archipelago', 'Earth', 'Fractal', 'PangaeaPlus', 'Shuffle'];
const SORTS     = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'views',  label: 'Most Viewed' },
];

interface FilterBarProps {
  currentFilters: SaveFilters;
}

export function FilterBar({ currentFilters }: FilterBarProps) {
  const router = useRouter();

  const update = useCallback((key: string, value: string) => {
    const params = new URLSearchParams();
    const merged: Record<string, string> = {
      ...(currentFilters.civilization && { civilization: currentFilters.civilization }),
      ...(currentFilters.difficulty   && { difficulty:   currentFilters.difficulty }),
      ...(currentFilters.gameSpeed    && { gameSpeed:    currentFilters.gameSpeed }),
      ...(currentFilters.mapType      && { mapType:      currentFilters.mapType }),
      ...(currentFilters.search       && { search:       currentFilters.search }),
      ...(currentFilters.sort         && { sort:         currentFilters.sort }),
    };
    if (value) merged[key] = value;
    else delete merged[key];
    delete merged['page'];  // reset to page 1 on filter change
    Object.entries(merged).forEach(([k, v]) => params.set(k, v));
    router.push(`/?${params.toString()}`);
  }, [currentFilters, router]);

  const selectCls = "bg-ink border border-gold/25 text-parch/80 text-sm font-body rounded-sm px-2 py-1.5 focus:outline-none focus:border-gold/50 hover:border-gold/40 transition-colors";

  return (
    <div className="flex flex-wrap gap-2 items-center">

      {/* Search */}
      <input
        type="text"
        placeholder="Search player, filename…"
        defaultValue={currentFilters.search ?? ''}
        onKeyDown={e => { if (e.key === 'Enter') update('search', (e.target as HTMLInputElement).value); }}
        className={`${selectCls} min-w-40`}
      />

      {/* Civilization */}
      <select className={selectCls}
              value={currentFilters.civilization ?? ''}
              onChange={e => update('civilization', e.target.value)}>
        <option value="">All Civs</option>
        {CIVS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>

      {/* Difficulty */}
      <select className={selectCls}
              value={currentFilters.difficulty ?? ''}
              onChange={e => update('difficulty', e.target.value)}>
        <option value="">All Difficulties</option>
        {DIFFS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>

      {/* Speed */}
      <select className={selectCls}
              value={currentFilters.gameSpeed ?? ''}
              onChange={e => update('gameSpeed', e.target.value)}>
        <option value="">All Speeds</option>
        {SPEEDS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>

      {/* Map */}
      <select className={selectCls}
              value={currentFilters.mapType ?? ''}
              onChange={e => update('mapType', e.target.value)}>
        <option value="">All Maps</option>
        {MAP_TYPES.map(m => <option key={m} value={m}>{m}</option>)}
      </select>

      {/* Sort */}
      <select className={selectCls}
              value={currentFilters.sort ?? 'newest'}
              onChange={e => update('sort', e.target.value)}>
        {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
      </select>

      {/* Clear */}
      {(currentFilters.civilization || currentFilters.difficulty || currentFilters.gameSpeed || currentFilters.mapType || currentFilters.search) && (
        <button onClick={() => router.push('/')}
                className="text-xs text-parch/40 hover:text-parch/70 transition-colors font-mono uppercase tracking-wider border border-parch/10 px-2 py-1.5 rounded-sm hover:border-parch/25">
          ✕ Clear
        </button>
      )}
    </div>
  );
}
