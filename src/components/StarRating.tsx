'use client';

import { useState, useOptimistic } from 'react';

interface StarRatingProps {
  saveId: string;
  initialAvg: number | null;
  initialCount: number;
  userRating: number | null;
  isLoggedIn: boolean;
}

export function StarRating({
  saveId,
  initialAvg,
  initialCount,
  userRating: initialUserRating,
  isLoggedIn,
}: StarRatingProps) {
  const [avg, setAvg]           = useState(initialAvg);
  const [count, setCount]       = useState(initialCount);
  const [userRating, setUserRating] = useState(initialUserRating);
  const [hovered, setHovered]   = useState(0);
  const [pending, setPending]   = useState(false);

  async function rate(score: number) {
    if (!isLoggedIn || pending) return;
    setPending(true);
    try {
      const res = await fetch(`/api/saves/${saveId}/ratings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score }),
      });
      if (res.ok) {
        const data = await res.json();
        setAvg(data.avgRating);
        setCount(data.ratingCount);
        setUserRating(score);
      }
    } finally {
      setPending(false);
    }
  }

  const display = hovered || userRating || 0;

  return (
    <div className="flex items-center gap-3">
      {/* Interactive stars */}
      <div className="flex gap-0.5" aria-label="Rate this save">
        {[1,2,3,4,5].map(star => (
          <button
            key={star}
            disabled={!isLoggedIn || pending}
            onClick={() => rate(star)}
            onMouseEnter={() => isLoggedIn && setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            className={`text-xl transition-colors ${
              star <= display
                ? 'text-gold'
                : 'text-parch/20 hover:text-gold/40'
            } disabled:cursor-default`}
            aria-label={`Rate ${star} stars`}
          >
            ★
          </button>
        ))}
      </div>

      {/* Aggregate */}
      <div className="text-sm text-parch/50 font-body">
        {avg != null ? (
          <span>
            <span className="text-gold-light font-semibold">{avg.toFixed(1)}</span>
            <span className="text-parch/30"> / 5</span>
            <span className="ml-1 text-parch/30">({count} rating{count !== 1 ? 's' : ''})</span>
          </span>
        ) : (
          <span className="italic">No ratings yet</span>
        )}
      </div>

      {userRating && (
        <span className="text-xs text-parch/30 font-mono">Your rating: {userRating}★</span>
      )}
      {!isLoggedIn && (
        <span className="text-xs text-parch/30 italic">Sign in to rate</span>
      )}
    </div>
  );
}
