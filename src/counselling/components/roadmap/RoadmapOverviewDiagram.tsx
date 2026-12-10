import React from 'react';
import { ArrowDown, ArrowRight, BookOpen, Briefcase, Compass, Cpu, GraduationCap, HeartPulse, Leaf, Palette, Shield, Wrench } from 'lucide-react';
import { CAREER_ROADMAP_ITEMS, STREAM_CATEGORIES } from '@/data/counselling/career-roadmap-data';
import { useLanguage } from '@/counselling/lib/context/LanguageContext';

const icons = {
  intermediate: GraduationCap,
  polytechnic: Cpu,
  iti: Wrench,
  paramedical: HeartPulse,
  vocational: Briefcase,
  defense: Shield,
  agriculture: Leaf,
  design: Palette,
};

export function RoadmapOverviewDiagram({ onSelectCategory }: { onSelectCategory: (category: string) => void }) {
  const { language } = useLanguage();
  const hi = language === 'hi';

  return <section aria-labelledby="roadmap-map-title" className="space-y-4">
    <div className="mx-auto max-w-lg rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 text-center sm:p-6">
      <Compass aria-hidden="true" className="mx-auto mb-2 h-6 w-6 text-blue-600" />
      <h2 id="roadmap-map-title" className="text-lg font-bold">{hi ? 'पढ़ाई और प्रशिक्षण के रास्ते' : 'Study and training routes'}</h2>
      <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{hi ? 'संबंधित करियर मार्ग देखने के लिए एक श्रेणी चुनें।' : 'Choose a category to see its career pathways.'}</p>
    </div>
    <ArrowDown aria-hidden="true" className="mx-auto h-5 w-5 text-[var(--color-text-secondary)]" />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {STREAM_CATEGORIES.filter((stream) => stream.key !== 'all').map((stream) => {
        const Icon = icons[stream.key as keyof typeof icons] ?? BookOpen;
        const count = CAREER_ROADMAP_ITEMS.filter((item) => item.category === stream.key).length;
        return <button key={stream.key} type="button" onClick={() => onSelectCategory(stream.key)}
          className="flex min-w-0 items-center gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 text-left hover:border-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500">
          <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-blue-600" />
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm font-bold leading-snug">{hi ? stream.titleHi : stream.title}</span>
            <span className="mt-1 block text-xs text-[var(--color-text-secondary)]">{hi ? `${count} मार्ग` : `${count} ${count === 1 ? 'path' : 'paths'}`}</span>
          </span>
          <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
        </button>;
      })}
    </div>
  </section>;
}
