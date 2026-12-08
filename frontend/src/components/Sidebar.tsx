'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Project, User } from '@/lib/api';
import {
  LayoutDashboard,
  Bell,
  Users,
  Shield,
  Plus,
  Settings as SettingsIcon,
  LogOut,
} from 'lucide-react';

interface SidebarProps {
  projects?: Project[];
  activeProjectId?: string;
  user: User | null;
  onAddProjectClick?: () => void;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  projects = [],
  activeProjectId,
  user,
  onAddProjectClick,
  onLogout,
}) => {
  const pathname = usePathname();

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  const getProjectColor = (index: number) => {
    const colors = [
      { bg: 'bg-blue-600/20', text: 'text-blue-400', border: 'border-blue-500/20' },
      { bg: 'bg-purple-600/20', text: 'text-purple-400', border: 'border-purple-500/20' },
      { bg: 'bg-emerald-600/20', text: 'text-emerald-400', border: 'border-emerald-500/20' },
      { bg: 'bg-amber-600/20', text: 'text-amber-400', border: 'border-amber-500/20' },
      { bg: 'bg-rose-600/20', text: 'text-rose-400', border: 'border-rose-500/20' },
    ];
    return colors[index % colors.length];
  };

  const isOverviewActive = pathname === '/dashboard' && !activeProjectId;
  const isAlertsActive = pathname === '/alerts';
  const isIamActive = pathname === '/settings/iam';
  const isRootActive = pathname === '/settings/root';
  const isSettingsActive = pathname === '/settings';

  return (
    <aside
      className="w-64 flex-shrink-0 flex flex-col justify-between border-r border-[#21262d] bg-[#0d1117] px-4 py-5 select-none h-screen sticky top-0"
      data-purpose="sidebar-navigation"
    >
      <div className="flex flex-col gap-6 overflow-y-auto">
        {/* Brand Header */}
        <Link href="/dashboard" className="flex items-center gap-3 px-2 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-500/20 text-white transition-transform group-hover:scale-105">
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M13 2L3 14h7v8l10-12h-7l0-8z" />
            </svg>
          </div>
          <span className="text-base font-semibold tracking-tight text-white">
            UptimeWatch
          </span>
        </Link>

        {/* Navigation */}
        <nav className="flex flex-col gap-1 text-sm font-medium">
          {/* Overview */}
          <Link
            href="/dashboard"
            className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
              isOverviewActive
                ? 'bg-blue-900/30 text-blue-400 font-semibold'
                : 'text-slate-400 hover:bg-[#161b22] hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Overview</span>
          </Link>

          {/* Alerts */}
          <Link
            href="/alerts"
            className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
              isAlertsActive
                ? 'bg-blue-900/30 text-blue-400 font-semibold'
                : 'text-slate-400 hover:bg-[#161b22] hover:text-slate-200'
            }`}
          >
            <Bell className="h-4 w-4" />
            <span>Alerts</span>
          </Link>

          {/* Access Control - Hidden for IAM users */}
          {user?.isRoot && (
            <>
              <div className="mt-5 mb-1 px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Access Control
              </div>

              <Link
                href="/settings/iam"
                className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
                  isIamActive
                    ? 'bg-blue-900/30 text-blue-400 font-semibold'
                    : 'text-slate-400 hover:bg-[#161b22] hover:text-slate-200'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>IAM users</span>
              </Link>

              <Link
                href="/settings/root"
                className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
                  isRootActive
                    ? 'bg-blue-900/30 text-blue-400 font-semibold'
                    : 'text-slate-400 hover:bg-[#161b22] hover:text-slate-200'
                }`}
              >
                <Shield className="h-4 w-4" />
                <span>Root account</span>
              </Link>
            </>
          )}

          {/* Projects Section */}
          <div className="mt-5 mb-1 flex items-center justify-between px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            <span>Your Projects</span>
            {onAddProjectClick && (
              <button
                type="button"
                onClick={onAddProjectClick}
                aria-label="Add Project"
                className="text-slate-500 hover:text-slate-300 transition-colors p-0.5 rounded cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {projects.length === 0 ? (
            <p className="px-3 py-1.5 text-xs text-slate-500">No projects yet</p>
          ) : (
            projects.map((proj, idx) => {
              const isProjectActive =
                activeProjectId === proj.id ||
                pathname === `/projects/${proj.id}`;
              const color = getProjectColor(idx);
              const initial = proj.name ? proj.name[0].toUpperCase() : 'P';

              return (
                <Link
                  key={proj.id}
                  href={`/projects/${proj.id}`}
                  className={`group flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                    isProjectActive
                      ? 'bg-blue-900/30 text-blue-300 font-semibold'
                      : 'text-slate-400 hover:bg-[#161b22] hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-semibold ${color.bg} ${color.text} border ${color.border}`}
                    >
                      {initial}
                    </span>
                    <span className="truncate">{proj.name}</span>
                  </div>
                  <span className="text-xs text-slate-500 group-hover:text-slate-400">
                    {proj.monitorCount ?? 0}
                  </span>
                </Link>
              );
            })
          )}
        </nav>
      </div>

      {/* Pinned Bottom User & Settings */}
      <div className="flex flex-col gap-2 pt-4 border-t border-[#21262d]">
        <Link
          href="/settings"
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
            isSettingsActive
              ? 'bg-blue-900/30 text-blue-400 font-semibold'
              : 'text-slate-400 hover:bg-[#161b22] hover:text-slate-200'
          }`}
        >
          <SettingsIcon className="h-4 w-4" />
          <span>Settings</span>
        </Link>

        {/* Profile Card */}
        <div className="flex items-center justify-between rounded-xl bg-[#161b22]/70 p-2 border border-[#21262d]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-950 border border-emerald-500/30 text-xs font-semibold text-emerald-400 shrink-0">
              {getInitials(user?.name || user?.email)}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-slate-200 truncate leading-snug">
                {user?.name || user?.email?.split('@')[0] || 'User'}
              </span>
              <span className="text-[11px] text-slate-500 truncate leading-snug">
                {user?.isRoot ? 'Root owner' : user?.role || 'Member'}
              </span>
            </div>
          </div>
          {onLogout && (
            <button
              onClick={onLogout}
              title="Sign out"
              className="text-slate-500 hover:text-rose-400 p-1 rounded transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
