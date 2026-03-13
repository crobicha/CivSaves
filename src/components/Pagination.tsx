import Link from 'next/link';
import type { SaveFilters } from '@/types';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  filters: SaveFilters;
}

export function Pagination({ currentPage, totalPages, filters }: PaginationProps) {
  function pageUrl(p: number) {
    const params = new URLSearchParams();
    if (filters.civilization) params.set('civilization', filters.civilization);
    if (filters.difficulty)   params.set('difficulty', filters.difficulty);
    if (filters.gameSpeed)    params.set('gameSpeed', filters.gameSpeed);
    if (filters.mapType)      params.set('mapType', filters.mapType);
    if (filters.search)       params.set('search', filters.search);
    if (filters.sort)         params.set('sort', filters.sort);
    params.set('page', String(p));
    return `/?${params.toString()}`;
  }

  const pages = Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
    if (totalPages <= 7) return i + 1;
    if (currentPage <= 4) return i + 1;
    if (currentPage >= totalPages - 3) return totalPages - 6 + i;
    return currentPage - 3 + i;
  });

  const linkCls = (active: boolean) =>
    `px-3 py-1.5 border text-xs font-mono rounded-sm transition-colors ${
      active
        ? 'border-gold/60 bg-gold/15 text-gold-light'
        : 'border-gold/20 text-parch/40 hover:border-gold/40 hover:text-parch/70'
    }`;

  return (
    <div className="flex justify-center gap-1.5 mt-8">
      {currentPage > 1 && (
        <Link href={pageUrl(currentPage - 1)} className={linkCls(false)}>←</Link>
      )}
      {pages.map(p => (
        <Link key={p} href={pageUrl(p)} className={linkCls(p === currentPage)}>
          {p}
        </Link>
      ))}
      {currentPage < totalPages && (
        <Link href={pageUrl(currentPage + 1)} className={linkCls(false)}>→</Link>
      )}
    </div>
  );
}
