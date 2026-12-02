// Counselling section header for teachers / school admins, in ShikshaSarthi's style:
// ShikshaSarthi Header + page bar with section tabs (Students · Analytics · Roadmap).
import React from 'react';
import { Link } from 'react-router-dom';
import { usePathname } from '@/counselling/shims/next-navigation';
import { Compass, Users, BarChart3, GitFork } from 'lucide-react';
import { useLanguage } from '@/counselling/lib/context/LanguageContext';
import { CounsellingBar } from '@/counselling/components/layout/CounsellingBar';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  teacherName?: string;
  schoolName?: string;
  onLogout?: () => void; // logout lives in ShikshaSarthi's main header
}

export function Header({ schoolName }: HeaderProps) {
  const pathname = usePathname();
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const isAdmin = typeof window !== 'undefined' && localStorage.getItem('userRole') === 'schooladmin';
  const base = isAdmin ? '/schooladmin/counselling' : '/teacher/counselling';

  const tabs = [
    {
      href: base,
      label: isHi ? 'विद्यार्थी' : 'Students',
      icon: Users,
      active: pathname === base || pathname.startsWith('/teacher/counselling/students'),
    },
    {
      href: `${base}/analytics`,
      label: isHi ? 'एनालिटिक्स' : 'Analytics',
      icon: BarChart3,
      active: pathname.endsWith('/counselling/analytics'),
    },
    {
      href: '/teacher/counselling/roadmap',
      label: isHi ? 'करियर रोडमैप' : 'Career Roadmap',
      icon: GitFork,
      active: pathname === '/teacher/counselling/roadmap',
    },
  ];

  return (
    <CounsellingBar
      title={isHi ? 'करियर परामर्श' : 'Career Counselling'}
      subtitle={schoolName}
      icon={<Compass className="h-7 w-7 text-edu-blue shrink-0" />}
      backHref={isAdmin ? '/schooladmin' : '/teacher'}
      backLabel={isHi ? 'डैशबोर्ड पर वापस' : 'Back to Dashboard'}
    >
      <nav className="flex flex-wrap gap-2" aria-label={isHi ? 'परामर्श अनुभाग' : 'Counselling sections'}>
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <Button key={t.href} asChild size="sm" variant={t.active ? 'default' : 'outline'} className={t.active ? 'bg-edu-blue hover:bg-blue-700' : 'bg-white/70'}>
              <Link to={t.href} aria-current={t.active ? 'page' : undefined}>
                <Icon className="h-4 w-4 mr-1.5" />
                {t.label}
              </Link>
            </Button>
          );
        })}
      </nav>
    </CounsellingBar>
  );
}
