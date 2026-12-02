import { CounsellingBar } from '@/counselling/components/layout/CounsellingBar';

import React from 'react';
import Link from '@/counselling/shims/next-link';
import {
  Compass,
  ArrowLeft,
  Sparkles,
  GitFork,
} from 'lucide-react';
import { ThemeToggle } from '@/counselling/components/ui/ThemeToggle';
import { LanguageToggle } from '@/counselling/components/ui/LanguageToggle';
import { useLanguage } from '@/counselling/lib/context/LanguageContext';
import { CareerRoadmapExplorer } from '@/counselling/components/roadmap/CareerRoadmapExplorer';

export default function StudentCareerRoadmapPage() {
  const { language } = useLanguage();
  const isHindi = language === 'hi';

  return (
    <div className=" text-[var(--color-text-primary)] font-sans antialiased selection:bg-blue-500/30 selection:text-[var(--color-text-primary)]">
      {/* Top Navbar */}
      <CounsellingBar
        title={isHindi ? 'करियर रोडमैप' : 'Career Pathways Roadmap'}
        subtitle={isHindi ? '10वीं के बाद के सभी रास्ते' : 'Every pathway after Class 10'}
        icon={<GitFork className="h-7 w-7 text-edu-blue shrink-0" />}
        backHref="/student/counselling"
        backLabel={isHindi ? 'विद्यार्थी पोर्टल' : 'Back to Portal'}
      />

      {/* Main Roadmap Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 sm:space-y-10">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-blue-300 text-xs font-bold tracking-wide">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isHindi ? '10वीं के बाद के सभी रास्ते' : 'Educational Pathways After 10th & 12th'}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-[var(--font-heading)] font-extrabold tracking-tight text-[var(--color-text-primary)]">
            {isHindi ? 'करियर एवं स्ट्रीम मार्गदर्शक' : 'Career & Stream Roadmap'}
          </h1>

          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
            {isHindi
              ? 'इंटरमीडिएट, पॉलिटेक्निक, आईटीआई, पैरामेडिकल और रक्षा सेवाओं के सभी मानक पाठ्यक्रम एवं उनके बाद मिलने वाले रोजगार।'
              : 'Detailed guide covering Intermediate (+2), Polytechnic Diplomas, ITI Craftsman Trades, Paramedical Diplomas, and Uniformed Services.'}
          </p>
        </div>

        <CareerRoadmapExplorer />
      </main>
    </div>
  );
}
