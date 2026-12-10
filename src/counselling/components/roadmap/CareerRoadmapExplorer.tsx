'use client';

import React, { useState } from 'react';
import { ArrowRight, GitFork, LayoutGrid, Printer, Search, Sparkles, TreePine, X } from 'lucide-react';
import { CAREER_ROADMAP_ITEMS, STREAM_CATEGORIES, type CareerStreamOption } from '@/data/counselling/career-roadmap-data';
import { CAREER_OUTLOOK, FUTURE_PATHS, CAREER_RESEARCH_URL } from '@/data/counselling/career-outlook';
import { RoadmapOverviewDiagram } from './RoadmapOverviewDiagram';
import { RoadmapTreeView } from './RoadmapTreeView';
import { RoadmapCardGrid } from './RoadmapCardGrid';
import { RoadmapDetailModal } from './RoadmapDetailModal';
import { useLanguage } from '@/counselling/lib/context/LanguageContext';

const modes = [
  { key: 'catalog', label: 'Explore paths', labelHi: 'करियर मार्ग', icon: LayoutGrid },
  { key: 'diagram', label: 'Pathway map', labelHi: 'मार्ग मानचित्र', icon: GitFork },
  { key: 'tree', label: 'Stream groups', labelHi: 'स्ट्रीम समूह', icon: TreePine },
  { key: 'future', label: 'Future paths', labelHi: 'भविष्य के रास्ते', icon: Sparkles },
] as const;

const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase().replace(/[.+-]/g, '');

export function CareerRoadmapExplorer() {
  const { language } = useLanguage();
  const hi = language === 'hi';
  const locale = hi ? 1 : 0;
  const [mode, setMode] = useState<(typeof modes)[number]['key']>('catalog');
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CareerStreamOption | null>(null);

  const terms = normalize(search).trim().split(/\s+/).filter(Boolean);
  const matches = (values: string[]) => {
    const text = normalize(values.join(' '));
    return terms.every((term) => text.includes(term));
  };

  const filtered = CAREER_ROADMAP_ITEMS.filter((item) => {
    const outlook = CAREER_OUTLOOK[item.id];
    return (category === 'all' || item.category === category) && matches([
      item.name, item.nameHi, item.shortDesc, item.shortDescHi,
      ...item.subjectsOrTrades, ...item.subjectsOrTradesHi, ...item.keyEntranceExams,
      ...item.higherEducationDegrees, ...item.higherEducationDegreesHi,
      ...item.careerRoles, ...item.careerRolesHi,
      ...(outlook ? [...outlook.prospects, ...outlook.growth] : []),
    ]);
  });
  const future = FUTURE_PATHS.filter((path) => matches([...path.name, ...path.summary]));
  const isFuture = mode === 'future';
  const isCatalog = mode === 'catalog';

  const clear = () => {
    setSearch('');
    setCategory('all');
  };

  const noResults = (
    <div className="rounded-2xl border border-dashed border-[var(--color-border-subtle)] p-8 text-center">
      <p className="font-semibold">{hi ? 'कोई करियर मार्ग नहीं मिला।' : 'No matching career paths.'}</p>
      <button type="button" onClick={clear} className="mt-3 min-h-10 rounded-lg px-3 text-sm font-semibold underline underline-offset-4">
        {hi ? 'खोज और फ़िल्टर हटाएँ' : 'Clear search and filters'}
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-slate-950 px-5 py-5 text-white sm:px-9 sm:py-8">
        <button type="button" onClick={() => window.print()} aria-label={hi ? 'प्रिंट' : 'Print'}
          className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-xl border border-white/30 text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white print:hidden">
          <Printer aria-hidden="true" className="h-4 w-4" />
        </button>
        <p className="mb-2 text-sm font-semibold" style={{ color: "#7dd3fc" }}>{hi ? 'कक्षा 10 और 12 के बाद' : 'After Class 10 and 12'}</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl" style={{ color: "white" }}>{hi ? 'करियर मार्गदर्शक' : 'Career roadmap'}</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base" style={{ color: "#cbd5e1" }}>
          {hi ? 'पढ़ाई, प्रशिक्षण और काम के रास्ते खोजें। पात्रता, आमदनी और आगे बढ़ने के विकल्प देखें।'
            : 'Explore study, training and work. See entry requirements, income guidance and options for your next step.'}
        </p>
      </section>

      <section className="space-y-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-3 sm:p-5 print:hidden">
        <div className="flex flex-wrap gap-2" role="group" aria-label={hi ? 'रोडमैप दृश्य' : 'Roadmap views'}>
          {modes.map(({ key, label, labelHi, icon: Icon }) => (
            <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${mode === key ? 'border-blue-700 bg-blue-700 text-white' : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-soft)] hover:border-blue-500'}`}>
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />{hi ? labelHi : label}
            </button>
          ))}
        </div>

        {(isCatalog || isFuture) && <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(11rem,0.36fr)]">
          <div>
            <label htmlFor="career-search" className="mb-1.5 block text-sm font-semibold">{hi ? 'करियर खोजें' : 'Search careers'}</label>
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[var(--color-text-secondary)]" />
              <input id="career-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)}
                placeholder={isFuture
                  ? (hi ? 'जैसे एआई, सौर ऊर्जा या इलेक्ट्रिक वाहन' : 'Try AI, solar or electric vehicles')
                  : (hi ? 'जैसे B.Tech, नर्सिंग या सौर ऊर्जा' : 'Try B.Tech, nursing or solar')}
                className="min-h-11 w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-soft)] py-2 pl-9 pr-11 text-sm placeholder:text-[var(--color-text-secondary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500" />
              {search && <button type="button" onClick={() => setSearch('')} aria-label={hi ? 'खोज हटाएँ' : 'Clear search'}
                className="absolute right-1 top-1 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-surface-soft)] hover:text-blue-600"><X className="h-4 w-4" /></button>}
            </div>
          </div>
          {isCatalog && <div>
            <label htmlFor="career-category" className="mb-1.5 block text-sm font-semibold">{hi ? 'श्रेणी' : 'Category'}</label>
            <select id="career-category" value={category} onChange={(event) => setCategory(event.target.value)}
              className="min-h-11 w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-soft)] px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500">
              {STREAM_CATEGORIES.map((stream) => <option key={stream.key} value={stream.key}>{hi ? stream.titleHi : stream.title}</option>)}
            </select>
          </div>}
        </div>}
      </section>

      {isCatalog && <>
        <p role="status" className="text-sm text-[var(--color-text-secondary)]">
          {hi ? `${filtered.length} करियर मार्ग` : `${filtered.length} career ${filtered.length === 1 ? 'path' : 'paths'}`}
        </p>
        {filtered.length ? <RoadmapCardGrid items={filtered} onSelectItem={setSelected} /> : noResults}
      </>}
      {mode === 'diagram' && <RoadmapOverviewDiagram onSelectCategory={(value) => {
        setCategory(value);
        setSearch('');
        setMode('catalog');
      }} />}
      {mode === 'tree' && <RoadmapTreeView onSelectItem={setSelected} />}
      {isFuture && <section aria-labelledby="future-paths-title" className="space-y-4">
        <h2 id="future-paths-title" className="text-2xl font-bold">{hi ? 'भविष्य के रास्ते' : 'Future paths'}</h2>
        <p className="text-sm text-[var(--color-text-secondary)]">{hi ? 'इन क्षेत्रों की बुनियाद सीखें और देखें कि शुरुआत कहाँ से करें।' : 'Explore what to learn and which study routes can get you started.'}</p>
        {future.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {future.map((path) => <article key={path.id} className="break-inside-avoid rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
            <h3 className="text-lg font-bold">{path.name[locale]}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">{path.summary[locale]}</p>
            <h4 className="mt-4 text-sm font-semibold">{hi ? 'यहाँ से शुरुआत करें' : 'Where to start'}</h4>
            <div className="mt-1 flex flex-col items-start">
              {path.starts.map((id) => {
                const item = CAREER_ROADMAP_ITEMS.find((entry) => entry.id === id);
                return item && <button key={id} type="button" onClick={() => setSelected(item)} className="flex min-h-10 items-center gap-2 break-words text-left text-sm font-semibold underline underline-offset-4 hover:text-blue-600">
                  {hi ? item.nameHi : item.name}<ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                </button>;
              })}
            </div>
            {path.sourceUrl && <a href={path.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-10 items-center text-sm underline underline-offset-4">{hi ? 'प्रशिक्षण स्रोत' : 'Training source'}</a>}
          </article>)}
        </div> : noResults}
      </section>}

      <details className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 sm:p-5">
        <summary className="cursor-pointer text-sm font-semibold">{hi ? 'रास्ता चुनने से पहले क्या जाँचें?' : 'What should I check before choosing a path?'}</summary>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          <li>{hi ? 'अपने बोर्ड या संस्थान से विषय, पात्रता, शुल्क और पाठ्यक्रम की मान्यता जाँचें।' : 'Verify subjects, eligibility, fees and course recognition with the board or institution.'}</li>
          <li>{hi ? 'काम की प्रकृति समझने के लिए स्थानीय नियोक्ता, प्रशिक्षु या करियर सलाहकार से बात करें।' : 'Talk to a local employer, apprentice or counsellor about what the work involves.'}</li>
        </ul>
        <a href={CAREER_RESEARCH_URL} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-10 items-center text-sm font-semibold underline underline-offset-4">
          {hi ? 'राष्ट्रीय करियर सेवा' : 'National Career Service'}
        </a>
      </details>

      <RoadmapDetailModal item={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
