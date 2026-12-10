import { Header } from '@/counselling/components/teacher/Header';
import { CareerRoadmapExplorer } from '@/counselling/components/roadmap/CareerRoadmapExplorer';

export default function CareerRoadmapPage() {
  return <>
    <Header />
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <CareerRoadmapExplorer />
    </main>
  </>;
}
