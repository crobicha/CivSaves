import type { Metadata } from 'next';
import { listSaves } from '@/lib/queries';
import { SaveCard } from '@/components/SaveCard';
import { FilterBar } from '@/components/FilterBar';
import { Pagination } from '@/components/Pagination';
import type { SaveFilters } from '@/types';

export const metadata: Metadata = { title: 'Browse Saves' };

interface PageProps {
  searchParams: SaveFilters & { page?: string };
}

export default async function BrowsePage({ searchParams }: PageProps) {
  const filters: SaveFilters = {
    civilization: searchParams.civilization,
    difficulty:   searchParams.difficulty,
    gameSpeed:    searchParams.gameSpeed,
    mapType:      searchParams.mapType,
    aiCiv:        searchParams.aiCiv,
    search:       searchParams.search,
    page:         Number(searchParams.page) || 1,
    sort:         (searchParams.sort as SaveFilters['sort']) || 'newest',
  };

  const { saves, total, page, pageSize } = await listSaves(filters);
  const totalPages = Math.ceil(total / pageSize);

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-4xl font-bold text-gold-light tracking-wide"
            style={{ textShadow: '0 0 40px rgba(201,168,76,0.3)' }}>
          Save Library
        </h1>
        <p className="mt-1 text-parch/50 font-body italic">
          {total.toLocaleString()} save{total !== 1 ? 's' : ''} in the archive
        </p>
      </div>

      <FilterBar currentFilters={filters} />

      {saves.length === 0 ? (
        <div className="text-center py-20 text-parch/30 font-body italic text-lg">
          No saves found matching your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
          {saves.map(save => (
            <SaveCard key={save.id} save={save} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          filters={filters}
        />
      )}
    </div>
  );
}
