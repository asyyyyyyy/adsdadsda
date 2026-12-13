import React from 'react';
import { Home, Moon, Package, Sun, Users, Wallet } from 'lucide-react';
import { DashboardRoute } from '../types/dashboard';

interface LayoutShellProps {
  activeRoute: DashboardRoute;
  onNavigate: (route: DashboardRoute) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  route: DashboardRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'products', label: 'Products', icon: Package },
  { route: 'invites', label: 'Invites', icon: Users },
  { route: 'wallet', label: 'Wallet', icon: Wallet },
];

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeRoute,
  onNavigate,
  theme,
  onToggleTheme,
  children,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F6] text-[#0F1E1B] dark:bg-[#091210] dark:text-[#F2F7F5]">
      <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/95 backdrop-blur-md dark:border-emerald-900/40 dark:bg-[#0E1A17]/95">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B5C] rounded-md"
          >
            <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
              <rect width="26" height="26" rx="8" fill="#0B6B5C" />
              <path
                d="M7.5 18.5V7.5L14.5 15.5V7.5"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="18.5" cy="17.5" r="2.2" fill="#F59E0B" />
            </svg>
            <span className="font-display text-base font-bold tracking-tight text-[#0F1E1B] dark:text-white">
              Narra
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-8" aria-label="Main navigation">
            {NAV_ITEMS.map(({ route, label }) => {
              const active = activeRoute === route;
              return (
                <button
                  key={route}
                  type="button"
                  onClick={() => onNavigate(route)}
                  className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#0B6B5C] dark:text-emerald-400'
                      : 'text-slate-600 hover:text-[#0F1E1B] dark:text-slate-400 dark:hover:text-emerald-100'
                  }`}
                >
                  {label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0B6B5C] dark:bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-950/15 bg-white text-slate-600 hover:bg-emerald-50/50 transition-colors shrink-0 dark:border-emerald-900/60 dark:bg-[#13221E] dark:text-emerald-200 dark:hover:bg-[#192D28]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 pt-5 pb-24 md:pb-10 sm:px-6">
        {children}
      </main>

      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 h-16 border-t border-emerald-950/10 bg-white/95 backdrop-blur-md dark:border-emerald-900/40 dark:bg-[#0E1A17]/95"
      >
        {NAV_ITEMS.map(({ route, label, icon: Icon }) => {
          const active = activeRoute === route;
          return (
            <button
              key={route}
              type="button"
              onClick={() => onNavigate(route)}
              className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                active
                  ? 'text-[#0B6B5C] dark:text-emerald-400'
                  : 'text-slate-500 hover:text-[#0F1E1B] dark:text-slate-400 dark:hover:text-emerald-100'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="mt-1 text-[10px] font-semibold uppercase tracking-wide">
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
