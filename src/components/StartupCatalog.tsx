import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { CatalogStartup } from '../types/auction';
import { formatLakhs } from '../lib/format';

interface StartupCatalogProps {
  startups: CatalogStartup[];
  loading: boolean;
  onRequeue: (startupId: number) => Promise<void>;
}

export function StartupCatalog({
  startups,
  loading,
  onRequeue,
}: StartupCatalogProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'sold' | 'skipped'>('all');
  const [query, setQuery] = useState('');
  const [requeueingId, setRequeueingId] = useState<number | null>(null);

  const counts = useMemo(() => {
    let pending = 0;
    let sold = 0;
    let skipped = 0;
    for (const s of startups) {
      if (s.status === 'sold') sold++;
      else if (s.status === 'skipped') skipped++;
      else pending++;
    }
    return { pending, sold, skipped, total: startups.length };
  }, [startups]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return startups.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q)
      );
    });
  }, [startups, statusFilter, query]);

  const handleRequeue = async (id: number) => {
    setRequeueingId(id);
    try {
      await onRequeue(id);
    } finally {
      setRequeueingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#EEEAE2]">
            Startup Catalog
          </h1>
          <p className="text-sm text-[#C7B29C] tabular-nums">
            {counts.total} Total Lots · {counts.pending} Pending · {counts.sold} Sold · {counts.skipped} Skipped
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#9B6471] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code or startup..."
              className="min-h-[36px] w-56 pl-9 pr-3 py-1.5 bg-[#1E161F] border border-[#C7B29C]/25 rounded-lg text-xs text-[#EEEAE2] placeholder:text-[#9B6471] focus:outline-none focus:border-[#F2F5D8]/70"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#2A1822] border border-[#C7B29C]/15 rounded-lg">
            {(
              [
                ['all', `All (${counts.total})`],
                ['pending', `Pending (${counts.pending})`],
                ['sold', `Sold (${counts.sold})`],
                ['skipped', `Skipped (${counts.skipped})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === key
                    ? 'bg-[#6C2933] text-[#F2F5D8]'
                    : 'text-[#C7B29C] hover:text-[#EEEAE2]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#1E161F] border border-[#C7B29C]/15 rounded-xl overflow-hidden">
        {loading && startups.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#C7B29C]">
            Loading startup catalog...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-1">
            <p className="text-sm font-semibold text-[#EEEAE2]">
              No startups match this filter
            </p>
            <p className="text-xs text-[#C7B29C]">
              Adjust your search text or status filter to view other lots.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#C7B29C]/15 bg-[#2A1822] text-xs font-semibold text-[#E5D7C5]">
                  <th className="py-3.5 px-5 w-24">Code</th>
                  <th className="py-3.5 px-4">Startup</th>
                  <th className="py-3.5 px-4 text-right">Base Price</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C7B29C]/10 text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#3B1B23]/30">
                    <td className="py-3.5 px-5 font-mono text-xs text-[#F2F5D8] tabular-nums">
                      {item.code}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#EEEAE2]">
                        {item.name}
                      </div>
                      <div className="text-xs text-[#C7B29C]">{item.tagline}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#E5D7C5] tabular-nums whitespace-nowrap">
                      {formatLakhs(item.basePriceLakhs)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          item.status === 'sold'
                            ? 'text-emerald-300'
                            : item.status === 'skipped'
                              ? 'text-[#F2F5D8]'
                              : 'text-[#C7B29C]'
                        }
                      >
                        {item.status === 'sold'
                          ? 'Sold'
                          : item.status === 'skipped'
                            ? 'Skipped'
                            : 'Pending'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      {item.status === 'sold' && item.soldPriceLakhs !== null ? (
                        <span className="font-mono text-xs text-[#E5D7C5] tabular-nums">
                          {item.soldToTeamName} · {formatLakhs(item.soldPriceLakhs)}
                        </span>
                      ) : item.status === 'skipped' ? (
                        <button
                          type="button"
                          onClick={() => handleRequeue(item.id)}
                          disabled={requeueingId === item.id}
                          className="px-3 py-1.5 bg-[#161219] hover:bg-[#3B1B23] border border-[#C7B29C]/25 rounded-md text-xs font-medium text-[#E5D7C5] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {requeueingId === item.id ? 'Re-queuing...' : 'Re-queue'}
                          </span>
                        </button>
                      ) : (
                        <span className="text-xs text-[#9B6471]">In queue</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
