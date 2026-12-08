'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import { useAuth } from '@/lib/auth-context';
import { alerts, AlertEvent, PageResponse } from '@/lib/api';
import {
  Search,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight,
  Send,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';

export default function AlertsPage() {
  const { user } = useAuth();

  const [alertsData, setAlertsData] = useState<PageResponse<AlertEvent>>({
    content: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
    last: true,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'DOWN' | 'RECOVERY' | 'TEST' | 'FAILED'>('ALL');
  const [page, setPage] = useState(0);
  const [testingAlert, setTestingAlert] = useState(false);
  const [testAlertMessage, setTestAlertMessage] = useState<string | null>(null);

  useEffect(() => {
    loadAlerts();
  }, [search, activeFilter, page]);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        size: 20,
      };

      if (search.trim()) {
        params.search = search.trim();
      }

      if (activeFilter === 'FAILED') {
        params.status = 'FAILED';
      } else if (activeFilter !== 'ALL') {
        params.type = activeFilter;
      }

      const res = await alerts.list(params);
      setAlertsData(res);
    } catch (err) {
      console.error('Error fetching alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerTest = async () => {
    try {
      setTestingAlert(true);
      setTestAlertMessage(null);
      const res = await alerts.test();
      setTestAlertMessage(res.message || 'Test alert dispatched successfully');
      setTimeout(() => setTestAlertMessage(null), 4000);
      await loadAlerts();
    } catch (err: any) {
      alert(err?.message || 'Failed to trigger test alert');
    } finally {
      setTestingAlert(false);
    }
  };

  const formatRecipient = (email: string) => {
    if (!email) return '—';
    const atIdx = email.indexOf('@');
    if (atIdx > 4) {
      return `${email.slice(0, 4)}••••${email.slice(atIdx)}`;
    }
    return email;
  };

  const formatEventTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const isToday = date.toDateString() === now.toDateString();
      const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (isToday) return `Today, ${timeStr}`;

      const yesterday = new Date();
      yesterday.setDate(now.getDate() - 1);
      if (date.toDateString() === yesterday.toDateString()) {
        return `Yesterday, ${timeStr}`;
      }

      return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;
    } catch {
      return isoString;
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Alert history</h1>
            <p className="text-sm text-slate-400 mt-1">
              Every alert email we sent, and whether it was delivered.
            </p>
          </div>

          <button
            onClick={handleTriggerTest}
            disabled={testingAlert}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 hover:text-white transition shadow-sm disabled:opacity-50"
            type="button"
          >
            <Send className="w-3.5 h-3.5 text-blue-400" />
            <span>{testingAlert ? 'Dispatching...' : 'Trigger test alert'}</span>
          </button>
        </header>

        {testAlertMessage && (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/40 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{testAlertMessage}</span>
          </div>
        )}

        {/* Search and Filter Bar */}
        <section className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search by monitor"
              className="w-full pl-10 pr-4 py-2 bg-[#10141f] border border-[#21293c] rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            />
          </div>

          {/* Filter Pills */}
          <nav aria-label="Alert filters" className="flex items-center space-x-1.5 p-1 bg-[#10141f] border border-[#21293c] rounded-lg overflow-x-auto">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'DOWN', label: 'Down' },
                { id: 'RECOVERY', label: 'Recovered' },
                { id: 'TEST', label: 'Test' },
                { id: 'FAILED', label: 'Failed' },
              ] as const
            ).map((filter) => {
              const isSelected = activeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  onClick={() => {
                    setActiveFilter(filter.id);
                    setPage(0);
                  }}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-all focus:outline-none ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                  type="button"
                >
                  {filter.label}
                </button>
              );
            })}
          </nav>
        </section>

        {/* DataTableCard */}
        <div className="bg-[#0e121c] border border-[#1d2436] rounded-xl overflow-hidden shadow-2xl shadow-black/40">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#1d2436] bg-[#111724]/75 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 pl-5 pr-4 w-32" scope="col">Type</th>
                  <th className="py-3.5 px-4 min-w-[220px]" scope="col">Monitor</th>
                  <th className="py-3.5 px-4 min-w-[180px]" scope="col">Sent to</th>
                  <th className="py-3.5 px-4 min-w-[160px]" scope="col">Time</th>
                  <th className="py-3.5 px-4 min-w-[140px]" scope="col">Status</th>
                  <th className="py-3.5 pl-4 pr-5 text-right w-16" scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171f2f] text-slate-300 font-mono text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center">
                      <div className="inline-block w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    </td>
                  </tr>
                ) : alertsData.content.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500 font-sans">
                      No alert events found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  alertsData.content.map((alert) => {
                    const isDown = alert.type?.toUpperCase() === 'DOWN';
                    const isRecovery = alert.type?.toUpperCase() === 'RECOVERY';
                    const isTest = alert.type?.toUpperCase() === 'TEST';
                    const isDelivered =
                      alert.status?.toUpperCase() === 'DELIVERED' || alert.status?.toUpperCase() === 'SENT';

                    return (
                      <tr key={alert.id} className="hover:bg-[#141b2a]/60 transition-colors group font-sans">
                        {/* Type */}
                        <td className="py-4 pl-5 pr-4 whitespace-nowrap">
                          {isDown ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide bg-rose-500/15 text-rose-400 border border-rose-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mr-1.5" />
                              DOWN
                            </span>
                          ) : isRecovery ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5" />
                              RECOVERED
                            </span>
                          ) : isTest ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide bg-blue-500/15 text-blue-400 border border-blue-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mr-1.5" />
                              TEST
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide bg-amber-500/15 text-amber-400 border border-amber-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mr-1.5" />
                              {alert.type}
                            </span>
                          )}
                        </td>

                        {/* Monitor */}
                        <td className="py-4 px-4">
                          <Link
                            href={alert.monitorId ? `/monitors/${alert.monitorId}` : '#'}
                            className="font-medium text-white group-hover:text-blue-300 transition-colors"
                          >
                            {alert.monitorName || 'Monitor'}
                          </Link>
                          {alert.projectName && (
                            <div className="text-xs text-slate-500 flex items-center space-x-1.5 mt-0.5">
                              <span className="inline-block w-1.5 h-1.5 rounded-full bg-slate-600" />
                              <span>{alert.projectName}</span>
                            </div>
                          )}
                        </td>

                        {/* Sent to */}
                        <td className="py-4 px-4 whitespace-nowrap text-slate-400 font-mono text-xs">
                          {formatRecipient(alert.recipient)}
                        </td>

                        {/* Time */}
                        <td className="py-4 px-4 whitespace-nowrap text-slate-300 text-xs font-sans">
                          {formatEventTime(alert.createdAt)}
                        </td>

                        {/* Status */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          {isDelivered ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                              <CheckCircle className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                              Delivered
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/25">
                              <XCircle className="w-3.5 h-3.5 mr-1 text-rose-400" />
                              Failed
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-4 pl-4 pr-5 whitespace-nowrap text-right">
                          <Link
                            href={alert.monitorId ? `/monitors/${alert.monitorId}` : '#'}
                            className="text-slate-500 hover:text-slate-300 p-1 rounded-md transition-colors inline-block"
                            title="View monitor"
                          >
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-[#1d2436] bg-[#111724]/40 text-xs text-slate-400">
            <div>
              Showing {alertsData.content.length} of {alertsData.totalElements} events
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="p-1.5 rounded-lg bg-[#1a1b22] hover:bg-[#23252e] border border-neutral-800 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-4 h-4 text-neutral-400" />
              </button>
              <span className="px-2">Page {page + 1}</span>
              <button
                type="button"
                onClick={() => setPage(page + 1)}
                disabled={alertsData.last || page + 1 >= alertsData.totalPages}
                className="p-1.5 rounded-lg bg-[#1a1b22] hover:bg-[#23252e] border border-neutral-800 disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
