import { ArrowRight, Newspaper, X } from 'lucide-react';
import { NewsFlashItem } from '../data/newsFlashes';

interface NewsFlashModalProps {
  news: NewsFlashItem | null;
  actionLabel?: string;
  onContinue: () => void;
}

export function NewsFlashModal({
  news,
  actionLabel = 'Continue to Next Startup',
  onContinue,
}: NewsFlashModalProps) {
  if (!news) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[3px] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="news-flash-headline"
    >
      <div className="bg-[#1E161F] border border-[#F2F5D8]/40 rounded-xl max-w-2xl w-full overflow-hidden text-[#EEEAE2]">
        {/* Breaking Dispatch Top Strip */}
        <div className="bg-[#6C2933] px-6 py-4 flex items-center justify-between gap-4 border-b border-[#F2F5D8]/20">
          <div className="flex items-center gap-3 min-w-0">
            <Newspaper
              className="w-5 h-5 text-[#F2F5D8] shrink-0"
              aria-hidden="true"
            />
            <span className="font-mono text-xs font-bold tracking-[0.18em] text-[#F2F5D8] whitespace-nowrap">
              NEWS FLASH · DISPATCH {news.id} OF 10
            </span>
          </div>
          <button
            type="button"
            onClick={onContinue}
            aria-label="Close news flash"
            className="p-1 text-[#F2F5D8]/80 hover:text-[#F2F5D8] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dispatch Body */}
        <div className="p-7 sm:p-10 space-y-6">
          <div className="space-y-1.5 text-xs text-[#C7B29C]">
            <p className="font-semibold tracking-[0.12em] uppercase text-[#E5D7C5]">
              {news.category}
            </p>
            <p>{news.eventTitle}</p>
          </div>

          <h2
            id="news-flash-headline"
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F2F5D8] leading-[1.15]"
          >
            {news.headline}
          </h2>

          <p className="text-[15px] sm:text-base text-[#EEEAE2]/90 leading-[1.75]">
            {news.body}
          </p>

          <div className="py-4 border-y border-[#C7B29C]/20">
            <p className="text-sm italic text-[#E5D7C5] leading-relaxed">
              &ldquo;{news.punchline}&rdquo;
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="text-xs text-[#9B6471]">
              Market impact applied silently in backend valuations.
            </span>
            <button
              type="button"
              onClick={onContinue}
              className="min-h-[46px] px-6 py-2.5 bg-[#6C2933] hover:bg-[#82323E] text-[#F2F5D8] border border-[#F2F5D8]/25 text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F5D8]"
            >
              <span>{actionLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
