// ShikshaSarthi page chrome for counselling screens: the main ShikshaSarthi Header,
// then a page bar (back button, bold title, optional actions) in the same style as
// ShikshaSarthi's teacher/student pages.
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import SSHeader from '@/components/Header';
import { Button } from '@/components/ui/button';

interface CounsellingBarProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode; // e.g. section tabs
}

export function CounsellingBar({ title, subtitle, backHref, backLabel, icon, actions, children }: CounsellingBarProps) {
  return (
    <>
      <SSHeader />
      <div className="edu-container w-full pt-6 md:pt-8 print:hidden">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 min-w-0">
            {backHref && (
              <Button asChild variant="ghost" size="icon" className="shrink-0 mt-0.5" title={backLabel}>
                <Link to={backHref} aria-label={backLabel}>
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              </Button>
            )}
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
                {icon}
                <span className="truncate">{title}</span>
              </h1>
              {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </>
  );
}
