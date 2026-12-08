'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import HealthGauge from '@/components/HealthGauge';
import Badge from '@/components/ui/Badge';
import { useAuth } from '@/lib/auth-context';
import { overview, OverviewData } from '@/lib/api';
import { generateOverviewPdf } from '@/lib/pdf-report';
import {
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowUpRight,
  FileDown,
} from 'lucide-react';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExportPdf = () => {
    if (!data) return;
    try {
      setExportingPdf(true);
      generateOverviewPdf(data, user);
    } catch (err: any) {
      console.error('Failed to generate PDF report:', err);
    } finally {
      setExportingPdf(false);
    }
  };

  const fetchOverview = useCallback(async (isSilent = false) => {
    if (!isSilent) setRefreshing(true);
    try {
      const result = await overview.get();
      setData(result);
      setError(null);
    } catch (err: any) {
      console.error('Failed to load overview data:', err);
      if (!isSilent) {
        setError(err.message || 'Failed to refresh overview data');
      }
    } finally {
      if (!isSilent) setRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user) {
      fetchOverview();
    }
  }, [user, authLoading, router, fetchOverview]);

  // Silent live poll every 10 seconds
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      fetchOverview(true);
    }, 10000);
    return () => clearInterval(interval);
  }, [user, fetchOverview]);

  return (
    <AppLayout>
      {/* Header Section */}
      <section className="flex items-center justify-between" data-purpose="page-header">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Overview</h1>
          <p className="text-sm text-slate-400 mt-1">Health across all your projects.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={!data || exportingPdf}
            title="Export Overview Report as PDF"
            className="inline-flex items-center gap-2 rounded-lg border border-[#2d333b] bg-[#161b22] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#21262d] hover:border-slate-600 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <FileDown className={`h-3.5 w-3.5 text-slate-400 ${exportingPdf ? 'animate-bounce' : ''}`} />
            <span>{exportingPdf ? 'Generating...' : 'Export PDF'}</span>
          </button>

          <button
            type="button"
            onClick={() => fetchOverview(false)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2d333b] bg-[#161b22] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#21262d] hover:border-slate-600 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-slate-400 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {/* Loading Skeleton */}
      {loading && !data && (
        <div className="flex flex-col gap-6 animate-pulse">
          <div className="h-16 rounded-xl bg-[#161b22]" />
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-6 h-56 rounded-xl bg-[#161b22]" />
            <div className="md:col-span-6 h-56 rounded-xl bg-[#161b22]" />
          </div>
          <div className="h-48 rounded-xl bg-[#161b22]" />
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl border border-rose-900/50 bg-rose-950/20 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* Incident Alert Callout Banner */}
          {data.alertBanner?.hasActiveIncident && (
            <section data-purpose="incident-alert-banner">
              <div className="flex items-center gap-3.5 rounded-xl border border-amber-900/60 bg-amber-950/20 px-4 py-3.5 text-amber-200 shadow-sm">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center text-amber-400">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-amber-300">
                    {data.alertBanner.message}
                  </span>
                  <span className="text-xs text-amber-400/80">
                    {data.alertBanner.details}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Overall Health & Metrics Row */}
          <section className="grid grid-cols-1 md:grid-cols-12 gap-5" data-purpose="metrics-summary-row">
            {/* Overall Health Gauge Card (Left) */}
            <div className="md:col-span-6 flex flex-col justify-between rounded-xl border border-[#21262d] bg-[#161b22] p-5 shadow-sm">
              <h2 className="text-xs font-medium text-slate-400">Overall health</h2>
              <div className="relative flex flex-col items-center justify-center my-3">
                <HealthGauge
                  score={data.overallHealthScore}
                  label={data.overallHealthStatus}
                  size="md"
                />
              </div>
              <div className="h-1" />
            </div>

            {/* Quick Status Breakdown (Right Stacked) */}
            <div className="md:col-span-6 flex flex-col gap-3">
              {/* Up Card */}
              <div className="flex-1 flex flex-col justify-center rounded-xl border border-[#21262d] bg-[#161b22] px-5 py-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="text-xs font-normal text-slate-400">Up</span>
                </div>
                <div className="text-2xl font-bold text-white mt-1">
                  {data.operationalSummary.up}
                </div>
              </div>

              {/* Down Card */}
              <div className="flex-1 flex flex-col justify-center rounded-xl border border-[#21262d] bg-[#161b22] px-5 py-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  <span className="text-xs font-normal text-slate-400">Down</span>
                </div>
                <div className="text-2xl font-bold text-white mt-1">
                  {data.operationalSummary.down}
                </div>
              </div>

              {/* Paused Card */}
              <div className="flex-1 flex flex-col justify-center rounded-xl border border-[#21262d] bg-[#161b22] px-5 py-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <span className="text-xs font-normal text-slate-400">Paused</span>
                </div>
                <div className="text-2xl font-bold text-white mt-1">
                  {data.operationalSummary.paused}
                </div>
              </div>
            </div>
          </section>

          {/* Projects Health List Card */}
          <section
            className="rounded-xl border border-[#21262d] bg-[#161b22] p-5 shadow-sm"
            data-purpose="projects-list-card"
          >
            <h2 className="text-sm font-semibold text-white mb-4">Projects</h2>
            {data.projectSummaries.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No projects configured yet.</p>
            ) : (
              <div className="flex flex-col divide-y divide-[#21262d]/70">
                {data.projectSummaries.map((proj) => {
                  const isDown = proj.statusLevel === 'DOWN';
                  const isPaused = proj.statusLevel === 'PAUSED';

                  let barColor = 'bg-emerald-500';
                  let pillStyle = 'bg-emerald-950/70 border-emerald-800/40 text-emerald-400';

                  if (isDown) {
                    barColor = 'bg-rose-400/90';
                    pillStyle = 'bg-rose-950/70 border-rose-800/40 text-rose-300';
                  } else if (isPaused) {
                    barColor = 'bg-amber-400';
                    pillStyle = 'bg-amber-950/70 border-amber-800/40 text-amber-400';
                  }

                  return (
                    <Link
                      key={proj.id}
                      href={`/projects/${proj.id}`}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4 hover:bg-[#1a202c]/40 px-2 rounded-lg transition-colors group"
                    >
                      <div className="flex items-center gap-3 w-40 shrink-0">
                        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600/20 text-xs font-semibold text-blue-400 border border-blue-500/20">
                          {proj.badgeInitial}
                        </span>
                        <div className="flex flex-col truncate">
                          <span className="text-sm font-semibold text-slate-200 group-hover:text-blue-400 transition-colors truncate">
                            {proj.name}
                          </span>
                          <span className="text-xs text-slate-500">
                            {proj.monitorCount} {proj.monitorCount === 1 ? 'monitor' : 'monitors'}
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="flex-1 max-w-xl mx-4">
                        <div className="h-1.5 w-full bg-[#21262d] rounded-full overflow-hidden flex">
                          <div
                            className={`h-full ${barColor} rounded-full transition-all duration-500`}
                            style={{ width: `${proj.uptimePercentage}%` }}
                          />
                        </div>
                      </div>

                      {/* Metric & Pill */}
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-medium text-slate-300">
                          {proj.uptimePercentage}%
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${pillStyle}`}
                        >
                          {proj.statusPill}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Incidents Card */}
          <section
            className="rounded-xl border border-[#21262d] bg-[#161b22] p-5 shadow-sm"
            data-purpose="recent-incidents-card"
          >
            <h2 className="text-sm font-semibold text-white mb-4">Recent incidents</h2>
            {data.recentIncidents.length === 0 ? (
              <div className="flex items-center gap-2.5 py-2 text-xs text-slate-400">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>No ongoing incidents recorded. All systems green.</span>
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-[#21262d]/70">
                {data.recentIncidents.map((inc) => (
                  <Link
                    key={`${inc.monitorId}-${inc.timestamp}`}
                    href={`/monitors/${inc.monitorId}`}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between hover:bg-[#1a202c]/40 px-2 rounded-lg transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-rose-500/90">
                        <XCircle className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-200 group-hover:text-blue-400 transition-colors">
                          {inc.monitorName}
                        </span>
                        <span className="text-xs text-slate-500">
                          {inc.description}
                        </span>
                      </div>
                    </div>
                    <div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-rose-950/80 border border-rose-800/40 text-rose-300">
                        {inc.status}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Slowest Monitors (24h avg) Card */}
          <section
            className="rounded-xl border border-[#21262d] bg-[#161b22] p-5 shadow-sm"
            data-purpose="slowest-monitors-card"
          >
            <h2 className="text-sm font-semibold text-white mb-4">Slowest monitors (24h avg)</h2>
            {data.slowestMonitors.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No latency history recorded yet.
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {data.slowestMonitors.map((m) => {
                  let barColor = 'bg-emerald-500';
                  if (m.avgResponseTimeMs > 2000) {
                    barColor = 'bg-rose-400/90';
                  } else if (m.avgResponseTimeMs > 500) {
                    barColor = 'bg-amber-400';
                  }

                  return (
                    <Link
                      key={m.monitorId}
                      href={`/monitors/${m.monitorId}`}
                      className="flex items-center justify-between gap-4 hover:bg-[#1a202c]/40 px-2 py-1 rounded-lg transition-colors group"
                    >
                      <span className="text-sm font-medium text-slate-200 w-36 shrink-0 group-hover:text-blue-400 transition-colors truncate">
                        {m.monitorName}
                      </span>
                      <div className="flex-1 bg-[#21262d] h-2 rounded-full overflow-hidden flex items-center">
                        <div
                          className={`h-full ${barColor} rounded-full transition-all duration-500`}
                          style={{ width: `${m.relativePercent}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-slate-300 w-24 text-right shrink-0">
                        {m.avgResponseTimeMs} ms
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </AppLayout>
  );
}
