import { GitFork } from 'lucide-react';
import { CounsellingBar } from '@/counselling/components/layout/CounsellingBar';
import { CareerRoadmapExplorer } from '@/counselling/components/roadmap/CareerRoadmapExplorer';
import { useLanguage } from '@/counselling/lib/context/LanguageContext';

export default function StudentCareerRoadmapPage() {
  const { language } = useLanguage();
  const hi = language === 'hi';
  return <>
    <CounsellingBar
      title={hi ? 'करियर रोडमैप' : 'Career roadmap'}
      icon={<GitFork className="h-7 w-7 text-edu-blue" />}
      backHref="/student/counselling"
      backLabel={hi ? 'विद्यार्थी पोर्टल' : 'Student portal'}
    />
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <CareerRoadmapExplorer />
    </main>
  </>;
}
