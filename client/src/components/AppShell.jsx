import React, { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Swords,
  Gamepad2,
  Puzzle,
  BarChart3,
  LineChart,
  Users,
  Settings,
  Box,
  Search,
  Bell,
  Plus,
  Home,
  User,
  Trophy,
  Crown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import CheckMateLogo from './CheckMateLogo';
import LanguageSwitcher from './LanguageSwitcher';

export default function AppShell({ children, collapsedSidebar = false, hideTopBar = false }) {
  const {
    user,
    t,
    isPro,
    openProModal,
    searchQuery,
    setSearchQuery,
    notifications,
    markNotificationsRead,
    setCustomGameModalOpen,
    setAuthModalOpen,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();
  const unreadCount = notifications.filter((n) => n.unread).length;

  const NAV_ITEMS = [
    { to: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/arcade', label: t.nav.arcade, icon: Gamepad2 },
    { to: '/puzzles', label: t.nav.puzzles, icon: Puzzle },
    { to: '/leaderboard', label: t.nav.leaderboard, icon: BarChart3 },
    { to: '/analysis/gm_101', label: t.nav.analytics, icon: LineChart },
    { to: '/friends', label: t.nav.friends, icon: Users },
    { to: '/chess-3d', label: t.nav.chess3d, icon: Box },
    { to: '/settings', label: t.nav.settings, icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#0B0F14] text-[#F9FAFB] flex">
      {/* Desktop Slim Fixed Left Sidebar */}
      <aside
        className={`hidden md:flex flex-col fixed inset-y-0 left-0 z-30 bg-[#0E131B] border-r border-white/[0.08] transition-all duration-200 ${
          collapsedSidebar ? 'w-[72px]' : 'w-[220px]'
        }`}
      >
        <div className="h-20 px-4 flex items-center justify-center border-b border-white/[0.06] overflow-hidden">
          <CheckMateLogo to="/" compact={collapsedSidebar} size={collapsedSidebar ? 'sm' : 'md'} />
        </div>

        <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.to === '/play'
                ? location.pathname.startsWith('/play')
                : item.to.startsWith('/analysis')
                ? location.pathname.startsWith('/analysis')
                : location.pathname === item.to;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsedSidebar ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30'
                    : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.04] border border-transparent'
                } ${collapsedSidebar ? 'justify-center px-0' : ''}`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!collapsedSidebar && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom User Profile Card */}
        <div className="p-3 border-t border-white/[0.06]">
          <button
            onClick={() => setAuthModalOpen(true)}
            className={`w-full flex items-center gap-2.5 p-2 rounded-xl bg-[#111822] border border-white/[0.08] hover:border-[#10B981]/40 transition-colors text-left ${
              collapsedSidebar ? 'justify-center' : ''
            }`}
          >
            <img
              src={user.avatar}
              alt={user.username}
              className="w-8 h-8 rounded-lg bg-[#0B0F14] shrink-0"
            />
            {!collapsedSidebar && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white truncate">{user.username}</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F59E0B]/20 text-[#F59E0B]">
                    {user.title}
                  </span>
                </div>
                <div className="text-[11px] font-mono text-[#10B981] tabular-nums">
                  {user.elo.rapid} ELO
                </div>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div
        className={`flex-1 flex flex-col min-w-0 pb-20 md:pb-0 ${
          collapsedSidebar ? 'md:pl-[72px]' : 'md:pl-[220px]'
        }`}
      >
        {!hideTopBar && (
          <header className="sticky top-0 z-20 h-14 sm:h-16 bg-[#0B0F14]/85 backdrop-blur-md border-b border-white/[0.08] px-2.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-0 max-w-md">
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#9CA3AF] absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.topbar.searchPlaceholder}
                className="w-full pl-8 sm:pl-9 pr-2 sm:pr-3 py-1.5 sm:py-2 rounded-xl bg-[#111822] border border-white/[0.08] text-xs sm:text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#10B981]"
              />
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <div className="hidden sm:block">
                <LanguageSwitcher />
              </div>

              {/* Notification Bell */}
              <div className="relative">
                <button
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    if (unreadCount > 0) markNotificationsRead();
                  }}
                  className="p-2 rounded-xl bg-[#111822] border border-white/[0.08] text-[#9CA3AF] hover:text-white relative"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#10B981] text-[#0B0F14] text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#111822] border border-white/10 shadow-2xl p-3 z-40">
                    <div className="flex items-center justify-between px-2 pb-2 border-b border-white/10">
                      <span className="text-xs font-bold text-white">{t.topbar.notifications}</span>
                      <button
                        onClick={() => setNotifOpen(false)}
                        className="text-[11px] text-[#10B981] hover:underline"
                      >
                        {t.topbar.close}
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-white/5 mt-1">
                      {notifications.map((n) => (
                        <div key={n.id} className="py-2.5 px-2">
                          <div className="text-xs font-semibold text-white">{n.title}</div>
                          <div className="text-[11px] text-[#9CA3AF] mt-0.5">{n.body}</div>
                          <div className="text-[10px] text-[#6B7280] mt-1">{n.time}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* PRO Monthly Subscription Button (Top-Right Corner) */}
              <button
                onClick={() => openProModal(null)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-extrabold text-xs transition-all ${
                  isPro
                    ? 'bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981]'
                    : 'bg-gradient-to-r from-[#F59E0B] to-[#d97706] text-[#0B0F14] shadow-goldGlow hover:opacity-95'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {isPro ? t.billing.proActive : t.billing.proBtn}
                </span>
                <span className="sm:hidden">PRO</span>
              </button>

              {/* + New Custom Game */}
              <button
                onClick={() => setCustomGameModalOpen(true)}
                className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-bold text-xs sm:text-sm transition-all shadow-emeraldGlow"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">{t.topbar.newGame}</span>
              </button>
            </div>
          </header>
        )}

        <main className="flex-1">{children}</main>
      </div>

      {/* Mobile Fixed Bottom Navigation (< 768px) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#0E131B]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5 px-1">
        {[
          { to: '/dashboard', label: t.mobileNav.home, icon: Home },
          { to: '/arcade', label: t.mobileNav.play, icon: Gamepad2 },
          { to: '/puzzles', label: t.nav.puzzles, icon: Puzzle },
          { to: '/leaderboard', label: t.mobileNav.rating, icon: Trophy },
          { to: '/settings', label: t.mobileNav.profile, icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/arcade'
              ? location.pathname.startsWith('/arcade') || location.pathname.startsWith('/play')
              : location.pathname === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors px-1 ${
                active ? 'text-[#10B981]' : 'text-[#9CA3AF]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
