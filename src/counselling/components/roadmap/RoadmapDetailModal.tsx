import React, { useEffect, useRef } from 'react';
import { Clock, ExternalLink, X } from 'lucide-react';
import type { CareerStreamOption } from '@/data/counselling/career-roadmap-data';
import { CAREER_INCOME, CAREER_OUTLOOK, CAREER_RESEARCH_URL } from '@/data/counselling/career-outlook';
import { useLanguage } from '@/counselling/lib/context/LanguageContext';

interface RoadmapDetailModalProps {
  item: CareerStreamOption | null;
  onClose: () => void;
}

export function RoadmapDetailModal({ item, onClose }: RoadmapDetailModalProps) {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const locale = hi ? 1 : 0;
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!item || !dialog || dialog.open) return;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [item]);

  if (!item) return null;
  const outlook = CAREER_OUTLOOK[item.id];
  const income = CAREER_INCOME[item.id];
  const sections = [
    { title: hi ? 'विषय या ट्रेड' : 'Subjects or trades', values: hi ? item.subjectsOrTradesHi : item.subjectsOrTrades },
    { title: hi ? 'प्रवेश परीक्षाएँ' : 'Entrance exams', values: item.keyEntranceExams },
    { title: hi ? 'आगे की पढ़ाई' : 'Further study', values: hi ? item.higherEducationDegreesHi : item.higherEducationDegrees },
    { title: hi ? 'काम के विकल्प' : 'Career roles', values: hi ? item.careerRolesHi : item.careerRoles },
  ];

  return <dialog ref={ref} onClose={onClose} aria-labelledby="career-detail-title"
    className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-0 text-[var(--color-text-primary)] shadow-2xl backdrop:bg-slate-950/65 print:hidden"
    onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <div>
      <header className="sticky top-0 z-10 flex items-start gap-4 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-4 sm:p-6">
        <div className="min-w-0 flex-1">
          <h2 id="career-detail-title" className="break-words text-xl font-bold sm:text-2xl">{hi ? item.nameHi : item.name}</h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-[var(--color-text-secondary)]"><Clock aria-hidden="true" className="h-4 w-4 shrink-0" />{hi ? item.durationHi : item.duration}</p>
        </div>
        <button type="button" onClick={() => ref.current?.close()} aria-label={hi ? 'बंद करें' : 'Close pathway'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] hover:bg-[var(--color-surface-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"><X className="h-5 w-5" /></button>
      </header>

      <div className="space-y-5 p-4 sm:p-6">
        <div>
          <h3 className="font-semibold">{hi ? 'पात्रता' : 'Eligibility'}</h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">{hi ? item.eligibilityHi : item.eligibility}</p>
        </div>


        <section className="space-y-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-soft)] p-4" aria-label={hi ? 'करियर के अवसर' : 'Career outlook'}>
          {outlook && <>
            <div><h3 className="font-semibold">{hi ? 'भविष्य की संभावनाएँ' : 'Career prospects'}</h3><p className="mt-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">{outlook.prospects[locale]}</p></div>
            <div><h3 className="font-semibold">{hi ? 'आगे बढ़ने के अवसर' : 'Growth opportunities'}</h3><p className="mt-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">{outlook.growth[locale]}</p></div>
          </>}
          <div>
            <h3 className="font-semibold">{hi ? 'अनुमानित आय' : 'Expected income'}</h3>
            {income ? <>
              <p className="mt-1 text-sm font-semibold">{income.range[locale]}</p>
              <p className="text-sm text-[var(--color-text-secondary)]">{income.scope[locale]} · <time dateTime={income.asOf}>{income.asOf}</time></p>
            </> : <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {hi ? 'इन भूमिकाओं की सत्यापित आय सीमा अभी उपलब्ध नहीं है। शहर, अनुभव, नियोक्ता और काम के प्रकार के अनुसार वेतन बदलता है।'
                : 'A verified range is pending for these roles. Compare recent listings for the specific role, location and experience level.'}
            </p>}
            <a href={income?.sourceUrl ?? CAREER_RESEARCH_URL} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-10 items-center gap-2 text-sm font-semibold underline underline-offset-4">
              {income ? (hi ? 'आय का स्रोत' : 'Income source') : (hi ? 'राष्ट्रीय करियर सेवा' : 'National Career Service')}<ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
          </div>
        </section>
        <div className="grid gap-3 sm:grid-cols-2">
          {sections.filter(({ values }) => values.length).map(({ title, values }) => <section key={title} className="min-w-0 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-soft)] p-4">
            <h3 className="font-semibold">{title}</h3>
            <ul className="mt-2 list-disc space-y-1 break-words pl-5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {values.map((value, index) => <li key={`${index}-${value}`}>{value}</li>)}
            </ul>
          </section>)}
        </div>
      </div>
    </div>
  </dialog>;
}
