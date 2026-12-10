import React from 'react';
import { ArrowRight, Clock } from 'lucide-react';
import { STREAM_CATEGORIES, type CareerStreamOption } from '@/data/counselling/career-roadmap-data';
import { useLanguage } from '@/counselling/lib/context/LanguageContext';

interface RoadmapCardGridProps {
  items: CareerStreamOption[];
  onSelectItem: (item: CareerStreamOption) => void;
}

export function RoadmapCardGrid({ items, onSelectItem }: RoadmapCardGridProps) {
  const { language } = useLanguage();
  const hi = language === 'hi';

  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {items.map((item) => {
      const category = STREAM_CATEGORIES.find((stream) => stream.key === item.category);
      return <article key={item.id} className="flex min-w-0 break-inside-avoid flex-col rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs text-[var(--color-text-secondary)]">
          <span className="font-semibold">{hi ? category?.titleHi : category?.title}</span>
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{hi ? item.durationHi : item.duration}</span>
        </div>
        <h2 className="mt-3 text-lg font-bold leading-snug">{hi ? item.nameHi : item.name}</h2>
        <p className="mb-3 mt-2 flex-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">{hi ? item.shortDescHi : item.shortDesc}</p>
        <button type="button" onClick={() => onSelectItem(item)}
          aria-label={hi ? `${item.nameHi} का मार्ग देखें` : `View ${item.name} pathway`}
          className="mt-auto flex min-h-11 items-center justify-between gap-2 rounded-lg bg-[var(--color-surface-soft)] px-3 text-left text-sm font-semibold hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 print:hidden">
          {hi ? 'पूरा मार्ग देखें' : 'View pathway'}<ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
        </button>
      </article>;
    })}
  </div>;
}
