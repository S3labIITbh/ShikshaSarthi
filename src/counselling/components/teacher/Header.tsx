import { clearAllAuth } from '@/lib/session';

import React, { useState } from 'react';
import { useRouter, usePathname } from '@/counselling/shims/next-navigation';
import Link from '@/counselling/shims/next-link';
import { LogOut, UserCheck, X, Compass, Users, BarChart3, GitFork, Home } from 'lucide-react';
import { ThemeToggle } from '@/counselling/components/ui/ThemeToggle';
import { LanguageToggle } from '@/counselling/components/ui/LanguageToggle';
import { useLanguage } from '@/counselling/lib/context/LanguageContext';
import { Button } from '@/counselling/components/ui/Button';

interface HeaderProps {
  teacherName?: string;
  schoolName?: string;
  onLogout?: () => void;
}

export function Header({ teacherName = 'Teacher', schoolName, onLogout }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { language } = useLanguage();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      if (onLogout) {
        await onLogout();
      } else {
        clearAllAuth(); // ShikshaSarthi logout
        router.push('/login');
      }
    } catch {
      router.push('/login');
    } finally {
      setIsLoggingOut(false);
      setShowLogoutModal(false);
    }
  };

  // ShikshaSarthi: link back to the main teacher / school admin dashboard.
  const homeHref = (typeof window !== 'undefined' && localStorage.getItem('userRole') === 'schooladmin') ? '/schooladmin' : '/teacher';
  const navItems = [
    {
      href: homeHref,
      label: 'ShikshaSarthi',
      icon: Home,
      isActive: false,
    },
    {
      href: '/teacher/counselling',
      label: language === 'hi' ? 'विद्यार्थी' : 'Students',
      icon: Users,
      isActive: pathname === '/teacher/counselling' || pathname.startsWith('/teacher/counselling/students'),
    },
    {
      href: '/teacher/counselling/analytics',
      label: language === 'hi' ? 'एनालिटिक्स' : 'Analytics',
      icon: BarChart3,
      isActive: pathname === '/teacher/counselling/analytics',
    },
    {
      href: '/teacher/counselling/roadmap',
      label: language === 'hi' ? 'करियर रोडमैप' : 'Career Roadmap',
      icon: GitFork,
      isActive: pathname === '/teacher/counselling/roadmap',
    },
  ];

  return (
    <>
      <header className="bg-[var(--color-surface)] border-b border-[var(--color-border-subtle)] sticky top-0 z-30 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between gap-4">
            {/* Brand Logo */}
            <Link href="/teacher/counselling" className="flex items-center gap-3 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-xs">
                <Compass className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h1 className="font-[var(--font-heading)] text-base leading-tight text-[var(--color-text-primary)]">
                  {language === 'hi' ? 'करियर ' : 'Career'}
                  <span className="text-gradient font-bold">{language === 'hi' ? 'मार्गदर्शक' : 'Discovery'}</span>{' '}
                  <span className="text-[var(--color-text-muted)] font-normal text-xs sm:text-sm">
                    | {language === 'hi' ? 'शिक्षक पोर्टल' : 'Educator Portal'}
                  </span>
                </h1>
                {schoolName && <p className="text-xs text-[var(--color-text-secondary)] font-normal truncate max-w-[200px] sm:max-w-xs">{schoolName}</p>}
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1 bg-[var(--color-surface-soft)] p-1 rounded-xl border border-[var(--color-border-subtle)]">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      item.isActive
                        ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                        : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${item.isActive ? 'text-indigo-600 dark:text-indigo-400' : ''}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* User Controls */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] text-xs text-[var(--color-text-secondary)]">
                <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>
                  {language === 'hi' ? 'लॉग इन:' : 'Logged in as'}{' '}
                  <strong className="text-[var(--color-text-primary)] font-semibold">{teacherName}</strong>
                </span>
              </div>

              <LanguageToggle />
              <ThemeToggle />

              <button
                type="button"
                onClick={() => setShowLogoutModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-soft)] border border-[var(--color-border-subtle)] transition-colors cursor-pointer"
                title={language === 'hi' ? 'लॉगआउट' : 'Log out'}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{language === 'hi' ? 'लॉगआउट' : 'Logout'}</span>
              </button>
            </div>
          </div>

          {/* Mobile Navigation Tabs */}
          <nav className="flex md:hidden items-center justify-around gap-1 py-2 border-t border-[var(--color-border-subtle)]">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    item.isActive
                      ? 'bg-[var(--color-surface-soft)] text-indigo-600 dark:text-indigo-400 font-bold'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Logout Confirmation Dialog Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--color-surface)] rounded-2xl p-6 max-w-md w-full border border-[var(--color-border-subtle)] shadow-xl space-y-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200 dark:border-rose-800">
                  <LogOut className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-[var(--font-heading)] text-[var(--color-text-primary)]">
                    {language === 'hi' ? 'लॉगआउट की पुष्टि करें' : 'Confirm Logout'}
                  </h3>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {language === 'hi' ? 'शिक्षक सत्र' : 'Educator Session'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
              {language === 'hi'
                ? 'क्या आप निश्चित रूप से शिक्षक पोर्टल से लॉग आउट करना चाहते हैं? कोई भी सहेजा न गया फ़ीडबैक ड्राफ़्ट रद्द हो जाएगा।'
                : 'Are you sure you want to log out of the Educator Portal? Any unsaved feedback draft will be discarded.'}
            </p>

            <div className="flex gap-3 justify-end pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowLogoutModal(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl"
                disabled={isLoggingOut}
              >
                {language === 'hi' ? 'रद्द करें' : 'Cancel'}
              </Button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                disabled={isLoggingOut}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isLoggingOut
                  ? language === 'hi'
                    ? 'लॉग आउट हो रहा है...'
                    : 'Logging out...'
                  : language === 'hi'
                  ? 'लॉगआउट की पुष्टि करें'
                  : 'Confirm Logout'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
