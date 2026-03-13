'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { Comment } from '@/types';

interface CommentThreadProps {
  saveId: string;
  initialComments: Comment[];
  isLoggedIn: boolean;
  currentUserId?: string;
}

export function CommentThread({
  saveId,
  initialComments,
  isLoggedIn,
  currentUserId,
}: CommentThreadProps) {
  const [comments, setComments] = useState(initialComments);
  const [body, setBody]         = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]       = useState('');

  async function submit() {
    if (!body.trim() || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`/api/saves/${saveId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: body.trim() }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? 'Failed to post comment');
        return;
      }
      const data = await res.json();
      setComments(prev => [...prev, data.comment]);
      setBody('');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteComment(id: string) {
    if (!confirm('Delete this comment?')) return;
    await fetch(`/api/saves/${saveId}/comments?commentId=${id}`, { method: 'DELETE' });
    setComments(prev => prev.filter(c => c.id !== id));
  }

  return (
    <section className="panel p-4">
      <h2 className="font-display text-xs uppercase tracking-widest text-gold mb-4">
        Comments ({comments.length})
      </h2>

      {/* Comment list */}
      {comments.length === 0 ? (
        <p className="text-parch/30 text-sm italic mb-4">No comments yet. Be the first!</p>
      ) : (
        <div className="space-y-4 mb-5">
          {comments.map(c => (
            <div key={c.id} className="flex gap-3">
              <div className="flex-shrink-0">
                {c.userImage ? (
                  <Image src={c.userImage} alt={c.userName ?? ''} width={32} height={32}
                         className="rounded-full border border-gold/20" />
                ) : (
                  <div className="w-8 h-8 rounded-full border border-gold/20 bg-gold/10 flex items-center justify-center text-gold text-xs font-display">
                    {(c.userName ?? '?')[0].toUpperCase()}
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-display text-parch/70">{c.userName ?? 'Anonymous'}</span>
                  <span className="text-xs text-parch/30 font-mono">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </span>
                  {currentUserId === c.userId && (
                    <button onClick={() => deleteComment(c.id)}
                            className="text-xs text-parch/20 hover:text-red-400 transition-colors ml-auto">
                      Delete
                    </button>
                  )}
                </div>
                <p className="text-parch/80 text-sm leading-relaxed whitespace-pre-wrap break-words">
                  {c.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Compose */}
      {isLoggedIn ? (
        <div className="border-t border-gold/10 pt-4">
          <textarea
            value={body}
            onChange={e => setBody(e.target.value)}
            placeholder="Leave a comment…"
            rows={3}
            maxLength={2000}
            className="w-full bg-ink/60 border border-gold/20 rounded-sm p-3 text-sm text-parch/80 placeholder-parch/25 font-body resize-none focus:outline-none focus:border-gold/40 transition-colors"
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-parch/25 font-mono">{body.length}/2000</span>
            <div className="flex items-center gap-3">
              {error && <span className="text-xs text-red-400">{error}</span>}
              <button
                onClick={submit}
                disabled={!body.trim() || submitting}
                className="px-4 py-1.5 border border-gold/40 text-gold font-display text-xs uppercase tracking-widest hover:bg-gold/10 transition-colors rounded-sm disabled:opacity-40 disabled:cursor-not-allowed">
                {submitting ? 'Posting…' : 'Post'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-parch/30 text-sm italic border-t border-gold/10 pt-4">
          <a href="/api/auth/signin" className="text-gold hover:underline">Sign in</a> to leave a comment.
        </p>
      )}
    </section>
  );
}
