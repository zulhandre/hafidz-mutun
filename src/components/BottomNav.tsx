import React from 'react';
import { Home, BookOpen, RefreshCw } from 'lucide-react';
import type { AppTab } from '../types/mutun';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  raguCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  raguCount,
}) => {
  const items: Array<{ id: AppTab; label: string; icon: React.ReactNode; badge?: boolean }> = [
    { id: 'beranda', label: 'Beranda', icon: <Home aria-hidden="true" className="h-[18px] w-[18px]" /> },
    { id: 'hafal', label: 'Hafal', icon: <BookOpen aria-hidden="true" className="h-[18px] w-[18px]" /> },
    {
      id: 'murajaah',
      label: "Muraja'ah",
      icon: <RefreshCw aria-hidden="true" className="h-[18px] w-[18px]" />,
      badge: raguCount > 0,
    },
  ];

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-1/2 z-30 w-full max-w-[440px] -translate-x-1/2 px-4 pt-2 pb-safe pointer-events-none"
    >
      <div className="pointer-events-auto flex items-center justify-between gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)]/95 p-1.5 shadow-[var(--shadow-float)] backdrop-blur-md">
        {items.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`relative flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-3 text-xs font-semibold transition-colors duration-200 active:scale-95 ${
                isActive
                  ? 'bg-[#18191F] text-white dark:bg-[#C9B6FA] dark:text-[#18191F] shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <span className="relative flex items-center">
                {item.icon}
                {item.badge && (
                  <span
                    aria-hidden="true"
                    className={`absolute -top-1 -right-1.5 h-2.5 w-2.5 rounded-full ring-2 ${
                      isActive
                        ? 'bg-[#FDE8A7] ring-[#18191F] dark:bg-[#18191F] dark:ring-[#C9B6FA]'
                        : 'bg-[#B45309] ring-[var(--bg-surface)]'
                    }`}
                  />
                )}
              </span>
              <span>{item.label}</span>
              {item.badge && (
                <span className="sr-only">({raguCount} maqtha perlu muraja&apos;ah)</span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
