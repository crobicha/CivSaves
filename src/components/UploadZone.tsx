'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

// ── Inline parser (same logic as civ5parser.ts, runs in browser) ──────────────
// We import the lookup tables from the shared module but re-implement the
// ArrayBuffer parsing here so it works without a server round-trip.
import {
  CIV_NAMES, LEADER_NAMES, DIFFICULTY_NAMES,
  SPEED_NAMES, SIZE_NAMES, ERA_NAMES, OPTION_NAMES,
  KNOWN_DLC, prettifyCityState, prettifyKey, lookup,
} from '@/lib/civ5parser';
import type { SaveMetadata } from '@/types';

// Re-export parseCiv5Save from the shared module; Next.js bundler handles it
// in the browser context since we don't use any Node-only APIs.
import { parseCiv5Save } from '@/lib/civ5parser';

// ─────────────────────────────────────────────────────────────────────────────

type UploadState = 'idle' | 'parsing' | 'preview' | 'uploading' | 'done' | 'error';

export function UploadZone() {
  const router = useRouter();
  const [state, setState]         = useState<UploadState>('idle');
  const [metadata, setMetadata]   = useState<SaveMetadata | null>(null);
  const [rawFile, setRawFile]     = useState<File | null>(null);
  const [errorMsg, setErrorMsg]   = useState('');
  const [dragOver, setDragOver]   = useState(false);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.match(/\.Civ5Save$/i)) {
      setErrorMsg('Please select a .Civ5Save file.');
      setState('error');
      return;
    }
    setState('parsing');
    try {
      const buf = await file.arrayBuffer();
      const meta = parseCiv5Save(buf);
      setMetadata(meta);
      setRawFile(file);
      setState('preview');
    } catch (err) {
      setErrorMsg(String(err));
      setState('error');
    }
  }, []);

  async function upload() {
    if (!rawFile || !metadata) return;
    setState('uploading');
    const form = new FormData();
    form.append('file', rawFile);

    try {
      const res = await fetch('/api/saves', { method: 'POST', body: form });
      if (!res.ok) {
        const data = await res.json();
        setErrorMsg(data.error ?? 'Upload failed');
        setState('error');
        return;
      }
      const { save } = await res.json();
      router.push(`/saves/${save.slug ?? save.id}`);
    } catch {
      setErrorMsg('Network error. Please try again.');
      setState('error');
    }
  }

  function reset() {
    setState('idle');
    setMetadata(null);
    setRawFile(null);
    setErrorMsg('');
  }

  // ── Drop zone ──
  if (state === 'idle' || state === 'error') {
    return (
      <div>
        <div
          className={`border-2 border-dashed rounded-sm p-14 text-center transition-colors cursor-pointer ${
            dragOver ? 'border-gold bg-gold/8' : 'border-gold/30 hover:border-gold/50'
          }`}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
          onClick={() => document.getElementById('file-input')?.click()}>
          <input id="file-input" type="file" accept=".Civ5Save" className="hidden"
                 onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
          <div className="text-4xl mb-3">🗺️</div>
          <p className="text-parch/60 font-body">
            <span className="text-gold-light font-semibold">Drop your .Civ5Save here</span>
            <br />
            <span className="text-sm">or click to browse</span>
          </p>
          <p className="text-xs text-parch/25 font-mono mt-3">Parsed locally · max 20 MB</p>
        </div>
        {state === 'error' && (
          <div className="mt-3 p-3 bg-red-900/20 border border-red-500/30 rounded-sm text-red-400 text-sm">
            {errorMsg}
            <button onClick={reset} className="ml-3 underline">Try again</button>
          </div>
        )}
      </div>
    );
  }

  // ── Parsing ──
  if (state === 'parsing') {
    return <div className="text-center py-16 text-parch/40 italic font-body">Parsing save file…</div>;
  }

  // ── Preview ──
  if (state === 'preview' && metadata) {
    const { player, settings, aiCivilizations, cityStates, gameOptions, dlc } = metadata;
    return (
      <div className="space-y-4">
        {/* Summary banner */}
        <div className="panel p-5 text-center">
          <div className="font-display text-xl text-gold-light font-bold">
            {player.leader} · {player.civilization}
          </div>
          <div className="text-parch/50 text-sm mt-1 font-body italic">
            {settings.difficulty} · {settings.gameSpeed} · {settings.mapType} · {settings.worldSize}
          </div>
          {player.name && (
            <div className="text-parch/40 text-xs font-mono mt-1">Player: {player.name}</div>
          )}
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="panel p-3">
            <h3 className="font-display text-xs uppercase tracking-widest text-gold mb-2">Eras</h3>
            <dl className="text-sm space-y-1">
              <div className="flex justify-between"><dt className="text-parch/40">Start</dt><dd>{settings.startEra}</dd></div>
              <div className="flex justify-between"><dt className="text-parch/40">Current</dt><dd>{settings.currentEra}</dd></div>
            </dl>
          </div>
          <div className="panel p-3">
            <h3 className="font-display text-xs uppercase tracking-widest text-gold mb-2">File</h3>
            <div className="text-xs font-mono text-parch/50 break-all">{rawFile?.name}</div>
            <div className="text-xs text-parch/30 mt-1">{((rawFile?.size ?? 0) / 1024).toFixed(1)} KB</div>
          </div>
        </div>

        {aiCivilizations.length > 0 && (
          <div className="panel p-3">
            <h3 className="font-display text-xs uppercase tracking-widest text-gold mb-2">
              AI Civs ({aiCivilizations.length})
            </h3>
            <div className="flex flex-wrap gap-1">
              {aiCivilizations.map(c => (
                <span key={c.key} className="tag tag-civ">{c.name}</span>
              ))}
            </div>
          </div>
        )}

        {gameOptions.length > 0 && (
          <div className="panel p-3">
            <h3 className="font-display text-xs uppercase tracking-widest text-gold mb-2">Options</h3>
            <div className="flex flex-wrap gap-1">
              {gameOptions.map(o => <span key={o.key} className="tag tag-opt">{o.name}</span>)}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button onClick={upload}
                  className="flex-1 py-2.5 border border-gold/50 text-gold font-display text-sm uppercase tracking-widest hover:bg-gold/10 transition-colors rounded-sm">
            Upload Save
          </button>
          <button onClick={reset}
                  className="px-4 py-2.5 border border-parch/15 text-parch/40 text-sm font-display uppercase tracking-widest hover:border-parch/30 transition-colors rounded-sm">
            Cancel
          </button>
        </div>
      </div>
    );
  }

  // ── Uploading ──
  if (state === 'uploading') {
    return <div className="text-center py-16 text-parch/40 italic font-body">Uploading…</div>;
  }

  return null;
}
