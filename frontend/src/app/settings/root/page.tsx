'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import { useAuth } from '@/lib/auth-context';
import {
  workspace,
  auditLogs,
  WorkspaceDetails,
  AuthAuditLog,
  PageResponse,
} from '@/lib/api';
import {
  Copy,
  Check,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Shield,
  Key,
  Globe,
  LogIn,
  LogOut,
} from 'lucide-react';

export default function RootAccountPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [workspaceDetails, setWorkspaceDetails] = useState<WorkspaceDetails | null>(null);
  const [workspaceNameInput, setWorkspaceNameInput] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Masking & copying
  const [showFullAccountId, setShowFullAccountId] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Audit logs state
  const [activeTab, setActiveTab] = useState<'ALL' | 'LOGIN' | 'LOGOUT'>('ALL');
  const [page, setPage] = useState(0);
  const [logsData, setLogsData] = useState<PageResponse<AuthAuditLog>>({
    content: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
    last: true,
  });
  const [loadingLogs, setLoadingLogs] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && !user.isRoot) {
      router.replace('/dashboard');
    } else if (user) {
      loadWorkspaceDetails();
      loadAuditLogs();
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      loadAuditLogs();
    }
  }, [activeTab, page]);

  const loadWorkspaceDetails = async () => {
    try {
      const details = await workspace.get();
      setWorkspaceDetails(details);
      setWorkspaceNameInput(details.workspaceName || '');
    } catch (err) {
      console.error('Error fetching workspace:', err);
    }
  };

  const loadAuditLogs = async () => {
    try {
      setLoadingLogs(true);
      const res = await auditLogs.list({
        eventType: activeTab,
        page,
        size: 20,
      });
      setLogsData(res);
    } catch (err) {
      console.error('Error fetching audit logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleSaveWorkspaceName = async () => {
    if (!workspaceNameInput.trim()) return;
    try {
      setIsSavingName(true);
      setSaveSuccess(false);
      const updated = await workspace.updateName(workspaceNameInput.trim());
      setWorkspaceDetails(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      alert(err?.message || 'Failed to update workspace name');
    } finally {
      setIsSavingName(false);
    }
  };

  const handleCopyAccountId = () => {
    const rawId = workspaceDetails?.accountId || user?.accountId || '517109849731';
    navigator.clipboard.writeText(rawId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleCopySignInUrl = () => {
    const url = workspaceDetails?.signInUrl || `${window.location.origin}/login`;
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const getMaskedAccountId = (id?: string) => {
    if (!id) return '5171 •••• 9731';
    if (id.length <= 8) return id;
    return `${id.slice(0, 4)} •••• ${id.slice(-4)}`;
  };

  const formatTimestamp = (isoString: string) => {
    try {
      const d = new Date(isoString);
      const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
      return { timeStr, dateStr };
    } catch {
      return { timeStr: isoString, dateStr: '' };
    }
  };

  return (
    <AppLayout>
      <div className="space-y-7">
        {/* Breadcrumb & Header Title */}
        <header className="space-y-1.5" data-purpose="page-header">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <span>Access control</span>
            <span className="text-slate-600">/</span>
            <span className="text-slate-300">Root account</span>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-100 tracking-tight">Root account</h1>
              <p className="text-sm text-slate-400 mt-0.5">Workspace details and sign-in history.</p>
            </div>
          </div>
        </header>

        {/* Workspace Configuration Card */}
        <section
          className="bg-[#0e131f] border border-slate-800/90 rounded-2xl p-6 shadow-sm space-y-6"
          data-purpose="workspace-details-card"
        >
          {/* Workspace Name Input */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-200" htmlFor="workspace-name">
              Workspace name
            </label>
            <p className="text-xs text-slate-400">Shown in the sidebar and on the IAM sign-in page.</p>
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <input
                id="workspace-name"
                type="text"
                value={workspaceNameInput}
                onChange={(e) => setWorkspaceNameInput(e.target.value)}
                placeholder="e.g. Acme Workspace"
                className="flex-1 bg-[#090d16] border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
              <button
                onClick={handleSaveWorkspaceName}
                disabled={isSavingName}
                type="button"
                className="px-5 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 text-sm font-medium text-slate-200 transition-colors shadow-sm whitespace-nowrap disabled:opacity-50"
              >
                {isSavingName ? 'Saving...' : saveSuccess ? 'Saved ✓' : 'Save name'}
              </button>
            </div>
          </div>

          <div className="border-t border-slate-800/80" />

          {/* Account Credentials & URL Rows */}
          <div className="space-y-6">
            {/* Account ID */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Account ID
                </p>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xl font-semibold tracking-wider text-slate-100">
                    {showFullAccountId
                      ? workspaceDetails?.accountId || user?.accountId || '517109849731'
                      : getMaskedAccountId(workspaceDetails?.accountId || user?.accountId)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setShowFullAccountId(!showFullAccountId)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                  type="button"
                >
                  {showFullAccountId ? 'Hide' : 'Show'}
                </button>
                <button
                  onClick={handleCopyAccountId}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                  type="button"
                >
                  {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                  <span>{copiedId ? 'Copied' : 'Copy ID'}</span>
                </button>
              </div>
            </div>

            {/* Root Email */}
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Root email</p>
              <p className="font-mono text-sm text-slate-300">
                {workspaceDetails?.rootEmail || user?.email || '—'}
              </p>
            </div>

            {/* Sign-in URL */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Sign-in URL for IAM users
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="flex-1 bg-[#090d16] border border-slate-800/90 rounded-xl px-4 py-2 font-mono text-sm text-slate-300 select-all overflow-x-auto">
                  {workspaceDetails?.signInUrl || `${typeof window !== 'undefined' ? window.location.origin : ''}/login`}
                </div>
                <button
                  onClick={handleCopySignInUrl}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                  type="button"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                  <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Login and logout history card */}
        <section
          className="bg-[#0e131f] border border-slate-800/90 rounded-2xl overflow-hidden shadow-sm"
          data-purpose="audit-log-history"
        >
          {/* Header with Filter Controls */}
          <div className="p-6 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-100">Login and logout history</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Every time the root account or IAM teammates signed in or out.
              </p>
            </div>

            {/* Filter Pills */}
            <div
              className="flex items-center bg-[#090d16] p-1 rounded-xl border border-slate-800/80 self-start sm:self-auto"
              data-purpose="history-filter-tabs"
            >
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: 'LOGIN', label: 'Logins' },
                  { id: 'LOGOUT', label: 'Logouts' },
                ] as const
              ).map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setPage(0);
                    }}
                    type="button"
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* History Table */}
          <div className="overflow-x-auto" data-purpose="table-wrapper">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-900/30">
                  <th className="py-3 px-6" scope="col">Event</th>
                  <th className="py-3 px-6" scope="col">Actor</th>
                  <th className="py-3 px-6" scope="col">Timestamp</th>
                  <th className="py-3 px-6 text-right sm:text-left" scope="col">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {loadingLogs ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center">
                      <div className="inline-block w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    </td>
                  </tr>
                ) : logsData.content.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-slate-500 text-xs">
                      No sign-in or sign-out events recorded for this criteria.
                    </td>
                  </tr>
                ) : (
                  logsData.content.map((log) => {
                    const isLogin = log.eventType?.toUpperCase() === 'LOGIN';
                    const { timeStr, dateStr } = formatTimestamp(log.createdAt);

                    return (
                      <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                        {/* Event */}
                        <td className="py-4 px-6 align-middle">
                          {isLogin ? (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              Login
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                                Logout
                              </div>
                              {log.sessionDuration && (
                                <div className="text-[11px] text-slate-400 block font-mono pl-0.5">
                                  {log.sessionDuration}
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Actor */}
                        <td className="py-4 px-6 align-middle text-xs">
                          <span className="text-slate-200 font-medium">
                            {log.actorName || (log.actorType === 'ROOT' ? 'Root Owner' : 'IAM User')}
                          </span>
                          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 uppercase">
                            {log.actorType}
                          </span>
                        </td>

                        {/* Timestamp */}
                        <td className="py-4 px-6 align-middle">
                          <p className="text-xs font-semibold text-slate-200 font-mono">{timeStr}</p>
                          <p className="text-[11px] text-slate-400">{dateStr}</p>
                        </td>

                        {/* Location */}
                        <td className="py-4 px-6 align-middle text-right sm:text-left text-xs font-medium text-slate-300">
                          {log.location || 'Pune, IN'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer / Pagination */}
          <div
            className="px-6 py-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 flex-wrap gap-3"
            data-purpose="table-pagination"
          >
            <p>
              Showing <span className="font-medium text-slate-200">{logsData.content.length}</span> of{' '}
              <span className="font-medium text-slate-200">{logsData.totalElements}</span> results
            </p>
            <div className="flex items-center gap-3">
              <span>
                Page <span className="text-slate-200 font-medium">{page + 1}</span> of{' '}
                <span className="text-slate-200 font-medium">{Math.max(1, logsData.totalPages)}</span>
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  onClick={() => setPage(Math.max(0, page - 1))}
                  disabled={page === 0}
                  className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-500 hover:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Previous Page"
                  type="button"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={logsData.last || page + 1 >= logsData.totalPages}
                  className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Next Page"
                  type="button"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
