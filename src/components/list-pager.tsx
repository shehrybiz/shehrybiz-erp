"use client";

type ListPagerProps = {
  page: number;
  hasMore: boolean;
  prevLabel: string;
  nextLabel: string;
  pageLabel: string;
  onPrev: () => void;
  onNext: () => void;
};

export function ListPager({
  page,
  hasMore,
  prevLabel,
  nextLabel,
  pageLabel,
  onPrev,
  onNext,
}: ListPagerProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <button
        type="button"
        disabled={page <= 1}
        onClick={onPrev}
        className="min-h-11 rounded-xl border border-[var(--erp-border)] px-4 text-sm font-medium text-slate-700 disabled:opacity-50"
      >
        {prevLabel}
      </button>
      <span className="text-sm tabular-nums text-slate-500">
        {pageLabel.replace("{n}", String(page))}
      </span>
      <button
        type="button"
        disabled={!hasMore}
        onClick={onNext}
        className="min-h-11 rounded-xl border border-[var(--erp-border)] px-4 text-sm font-medium text-slate-700 disabled:opacity-50"
      >
        {nextLabel}
      </button>
    </div>
  );
}
