'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import HealthGauge from '@/components/HealthGauge';
import ActuatorHealthView from '@/components/ActuatorHealthView';
import EditMonitorModal from '@/components/EditMonitorModal';
import NotificationSettingsModal from '@/components/NotificationSettingsModal';
import RequestDetailsModal from '@/components/RequestDetailsModal';
import { useAuth } from '@/lib/auth-context';
import {
  monitors,
  checks,
  statistics,
  projects,
  Monitor,
  CheckResult,
  UptimeStatistics,
  Project,
} from '@/lib/api';
import {
  RefreshCw,
  ExternalLink,
  Folder,
  Bell,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
} from 'lucide-react';

export default function MonitorDetailPage() {
  const { id } = useParams() as { id: string };
  const { user, loading: authLoading, hasPermission } = useAuth();
  const router = useRouter();

  const canUpdate = hasPermission('UPDATE');
  const canDelete = hasPermission('DELETE');

  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [stats, setStats] = useState<UptimeStatistics[]>([]);
  const [checkResults, setCheckResults] = useState<CheckResult[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UP' | 'DOWN'>('ALL');

  // Modals
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [selectedCheck, setSelectedCheck] = useState<CheckResult | null>(null);

  const formatCheckSummary = (result: CheckResult) => {
    const isUp = result.status === 'UP';
    const msg = (result.errorMessage || '').trim();

    if (isUp) {
      if (msg.startsWith('{') && (msg.includes('"components"') || msg.includes('"status"'))) {
        return {
          type: 'JSON',
          label: 'Actuator Health (JSON)',
          preview: 'Actuator health OK',
        };
      }
      if (msg.toLowerCase().startsWith('<!doctype') || msg.toLowerCase().startsWith('<html')) {
        return {
          type: 'HTML',
          label: 'HTML Document OK',
          preview: `200 OK (${Math.round(msg.length / 1024)} KB payload)`,
        };
      }
      return {
        type: 'CLEAN',
        label: result.httpStatus ? `${result.httpStatus} OK` : '200 OK',
        preview: 'Healthy OK',
      };
    } else {
      if (msg.toLowerCase().startsWith('<!doctype') || msg.toLowerCase().startsWith('<html')) {
        return {
          type: 'HTML',
          label: result.httpStatus ? `${result.httpStatus} error page` : 'Error page',
          preview: `HTTP ${result.httpStatus || 500} HTML document`,
        };
      }
      if (msg.toLowerCase().includes('timeout')) {
        return {
          type: 'TIMEOUT',
          label: 'Connection Timeout',
          preview: msg,
        };
      }
      if (msg.toLowerCase().includes('refused')) {
        return {
          type: 'REFUSED',
          label: 'Connection Refused',
          preview: msg,
        };
      }
      return {
        type: 'ERROR',
        label: result.httpStatus ? `${result.httpStatus} error page` : 'Check Failed',
        preview: msg ? (msg.length > 50 ? msg.slice(0, 50) + '...' : msg) : 'Health check failed',
      };
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && id) {
      loadMonitorData();
    }
  }, [user, authLoading, id, page]);

  const loadMonitorData = async (silent = false) => {
    try {
      if (!silent && !monitor) setLoading(true);
      if (!silent) setRefreshing(true);

      const [monitorData, statsData, checksData] = await Promise.all([
        monitors.get(id),
        statistics.get(id),
        checks.list(id, page, 25),
      ]);

      setMonitor(monitorData);
      setStats(statsData);
      setCheckResults(checksData);

      if (monitorData?.projectId) {
        try {
          const proj = await projects.get(monitorData.projectId);
          setProject(proj);
        } catch {
          // Ignore project fetch failure
        }
      }
    } catch (err) {
      console.error('Error loading monitor detail:', err);
    } finally {
      if (!silent) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  // Live auto-polling every 10 seconds (silent, no flicker)
  useEffect(() => {
    if (!user || !id) return;

    const interval = setInterval(() => {
      loadMonitorData(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [user, id, page]);

  const handlePauseResume = async () => {
    if (!monitor) return;
    try {
      if (monitor.enabled) {
        await monitors.pause(monitor.id);
      } else {
        await monitors.resume(monitor.id);
      }
      await loadMonitorData();
    } catch (err) {
      console.error('Error toggling status:', err);
    }
  };

  const handleDelete = async () => {
    if (!monitor) return;
    if (confirm(`Are you sure you want to delete "${monitor.name}"? All check logs will be purged.`)) {
      try {
        await monitors.delete(monitor.id);
        if (monitor.projectId) {
          router.push(`/projects/${monitor.projectId}`);
        } else {
          router.push('/dashboard');
        }
      } catch (err) {
        console.error('Error deleting monitor:', err);
      }
    }
  };

  if (authLoading || loading || !monitor) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </AppLayout>
    );
  }

  const isUp = monitor.currentStatus === 'UP';
  const isDown = monitor.currentStatus === 'DOWN';
  const isPaused = !monitor.enabled || monitor.currentStatus === 'PAUSED';
  const stats24h = stats.find((s) => s.period === '24h') || stats[0];

  // Calculate consecutive down checks
  let consecutiveDown = 0;
  for (const c of checkResults) {
    if (c.status === 'DOWN') {
      consecutiveDown++;
    } else {
      break;
    }
  }

  // Segmented timeline 30 checks (latest 30 or padded)
  const timeline30 = [...checkResults].slice(0, 30).reverse();
  const paddedTimeline: (CheckResult | null)[] = [];
  while (paddedTimeline.length < 30 - timeline30.length) {
    paddedTimeline.push(null);
  }
  const fullTimeline = [...paddedTimeline, ...timeline30];

  // Latency indicators
  const minLatency = stats24h?.minResponseTimeMs ?? 0;
  const avgLatency = stats24h?.avgResponseTimeMs ?? 0;
  const maxLatency = stats24h?.maxResponseTimeMs ?? 0;
  const latencyScale = Math.max(maxLatency, 100);

  const bestPercent = Math.min(Math.max((minLatency / latencyScale) * 100, 5), 85);
  const avgPercent = Math.min(Math.max((avgLatency / latencyScale) * 100, 15), 90);
  const peakPercent = 98;

  // Filtered check list
  const filteredChecks = checkResults.filter((c) => {
    if (statusFilter === 'ALL') return true;
    return c.status === statusFilter;
  });

  // Calculate health score
  const healthScore = stats24h ? Math.round(stats24h.uptimePercentage) : isUp ? 100 : 0;

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* HeaderRow */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-sm text-neutral-400 font-medium">
            <Folder className="w-4 h-4 text-neutral-400" />
            <Link
              href={monitor.projectId ? `/projects/${monitor.projectId}` : '/dashboard'}
              className="hover:text-neutral-200 transition-colors"
            >
              {project?.name || 'Project'}
            </Link>
            <span>/</span>
            <span className="text-white font-semibold">{monitor.name}</span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => loadMonitorData()}
              aria-label="Refresh status"
              className="p-2 rounded-lg bg-[#18191f] hover:bg-[#22242c] text-neutral-300 border border-neutral-800 transition-colors"
              type="button"
              title="Refresh status"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={() => setIsNotifOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18191f] hover:bg-[#22242c] text-neutral-300 text-xs font-medium border border-neutral-800 transition-colors"
              type="button"
            >
              <Bell className="w-3.5 h-3.5 text-neutral-400" />
              <span>Alerts</span>
            </button>

            {canUpdate && (
              <>
                <button
                  onClick={() => setIsEditOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-[#18191f] hover:bg-[#22242c] text-neutral-300 text-xs font-medium border border-neutral-800 transition-colors"
                  type="button"
                >
                  Edit
                </button>
                <button
                  onClick={handlePauseResume}
                  className="px-3 py-1.5 rounded-lg bg-[#18191f] hover:bg-[#22242c] text-neutral-300 text-xs font-medium border border-neutral-800 transition-colors"
                  type="button"
                >
                  {monitor.enabled ? 'Pause' : 'Resume'}
                </button>
              </>
            )}

            {canDelete && (
              <button
                onClick={handleDelete}
                className="px-3 py-1.5 rounded-lg bg-rose-950/20 hover:bg-rose-900/30 text-rose-400 text-xs font-medium border border-rose-900/40 transition-colors"
                type="button"
              >
                Delete
              </button>
            )}
          </div>
        </div>

        {/* OutageAlertBanner */}
        {(isDown || consecutiveDown > 0) && (
          <div
            className="bg-[#241113] border border-[#4d1d23] rounded-xl px-4 py-3 flex items-center gap-3 shadow-sm"
            data-purpose="status-alert-banner"
          >
            <div className="text-rose-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="text-sm">
              <span className="text-rose-300 font-semibold">{monitor.name} is down</span>
              <span className="text-rose-400/90 ml-1">
                Expected status {monitor.expectedStatusCode}, received{' '}
                {checkResults[0]?.httpStatus || 'error'}.{' '}
                {consecutiveDown > 1 ? `Down for ${consecutiveDown} checks in a row.` : 'Latest check failed.'}
              </span>
            </div>
          </div>
        )}

        {/* MonitorSummaryCard */}
        <section
          className="bg-[#15161a] border border-[#23252c] rounded-xl p-6 shadow-sm"
          data-purpose="monitor-overview-card"
        >
          {/* Top bar: Title, badge, and URL */}
          <div className="flex items-center gap-3 mb-6 flex-wrap">
            <h1 className="text-xl font-bold text-white tracking-tight">{monitor.name}</h1>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                isUp
                  ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/40'
                  : isDown
                  ? 'bg-rose-950/80 text-rose-400 border border-rose-800/40'
                  : 'bg-amber-950/80 text-amber-400 border border-amber-800/40'
              }`}
            >
              {monitor.currentStatus}
            </span>
            <a
              className="text-xs text-neutral-400 hover:text-neutral-200 flex items-center gap-1 ml-1 underline underline-offset-2"
              href={monitor.url}
              rel="noreferrer"
              target="_blank"
            >
              {monitor.url}
              <ExternalLink className="w-3 h-3 text-neutral-400 inline" />
            </a>
          </div>

          {/* Spec Grid and Health Meter */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Health Meter Semi-Circle */}
            <div className="md:col-span-4 flex flex-col items-center justify-center pt-2">
              <HealthGauge
                score={healthScore}
                label={
                  isPaused
                    ? 'Paused'
                    : healthScore >= 99
                    ? 'Healthy'
                    : healthScore >= 90
                    ? 'Degraded'
                    : 'Critical'
                }
              />
            </div>

            {/* Configuration & Target Spec List */}
            <div className="md:col-span-8 grid grid-cols-2 gap-y-4 gap-x-8 pl-4 border-l border-neutral-800/70">
              <div>
                <span className="text-xs text-neutral-400 block mb-0.5">Method</span>
                <span className="text-sm font-semibold text-neutral-200">{monitor.httpMethod}</span>
              </div>
              <div>
                <span className="text-xs text-neutral-400 block mb-0.5">Expected code</span>
                <span className="text-sm font-semibold text-neutral-200">
                  {monitor.expectedStatusCode} OK
                </span>
              </div>
              <div>
                <span className="text-xs text-neutral-400 block mb-0.5">Interval</span>
                <span className="text-sm font-semibold text-neutral-200">
                  Every {monitor.intervalSeconds}s
                </span>
              </div>
              <div>
                <span className="text-xs text-neutral-400 block mb-0.5">Timeout</span>
                <span className="text-sm font-semibold text-neutral-200">{monitor.timeoutMs} ms</span>
              </div>
            </div>
          </div>

          {/* Uptime Segmented Timeline Visualization */}
          <div className="mt-8 pt-5 border-t border-neutral-800/70">
            <div className="flex items-center justify-between text-xs text-neutral-400 mb-2 font-medium">
              <span>30 checks ago</span>
              <span
                className={`font-semibold ${
                  healthScore >= 99
                    ? 'text-emerald-400'
                    : healthScore >= 90
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {stats24h ? `${stats24h.uptimePercentage.toFixed(2)}% uptime` : '100.00% uptime'}
              </span>
              <span>Latest</span>
            </div>

            {/* 30 visual segments */}
            <div className="flex items-center gap-1.5 h-6">
              {fullTimeline.map((chk, idx) => {
                if (!chk) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="flex-1 h-full rounded-[2px] bg-neutral-800/90"
                      title="No check record"
                    />
                  );
                }
                const isCheckUp = chk.status === 'UP';
                return (
                  <button
                    key={chk.id || idx}
                    type="button"
                    onClick={() => setSelectedCheck(chk)}
                    title={`#${chk.id}: ${chk.status} (${chk.responseTimeMs ?? 0}ms) at ${new Date(
                      chk.checkedAt
                    ).toLocaleTimeString()}`}
                    className={`flex-1 h-full rounded-[2px] transition-all hover:scale-y-125 ${
                      isCheckUp
                        ? 'bg-emerald-500/80 hover:bg-emerald-400'
                        : 'bg-rose-500/80 hover:bg-rose-400'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* TimeframeMetricsRow */}
        <section
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          data-purpose="metrics-summary"
        >
          {['1h', '24h', '7d', '30d'].map((periodKey) => {
            const periodStat = stats.find((s) => s.period === periodKey);
            const periodTitle =
              periodKey === '1h'
                ? '1 hour'
                : periodKey === '24h'
                ? '24 hours'
                : periodKey === '7d'
                ? '7 days'
                : '30 days';

            const uptime = periodStat?.totalChecks
              ? `${periodStat.uptimePercentage.toFixed(2)}%`
              : '100.00%';
            const healthyRatio = periodStat
              ? `${periodStat.successfulChecks}/${periodStat.totalChecks} healthy`
              : '0/0 healthy';
            const avg = periodStat ? `${periodStat.avgResponseTimeMs} ms avg` : '0 ms avg';

            return (
              <div key={periodKey} className="bg-[#15161a] border border-[#23252c] rounded-xl p-4">
                <span className="text-xs text-neutral-400 font-medium block">{periodTitle}</span>
                <div className="text-2xl font-bold text-white mt-1 mb-2">{uptime}</div>
                <div className="text-xs text-neutral-400">{healthyRatio}</div>
                <div className="text-xs text-blue-400 font-medium">{avg}</div>
              </div>
            );
          })}
        </section>

        {/* LatencyDistributionSection */}
        <section
          className="bg-[#15161a] border border-[#23252c] rounded-xl p-5 shadow-sm"
          data-purpose="latency-summary-card"
        >
          <h2 className="text-sm font-semibold text-neutral-300 mb-5">Latency, last 24h</h2>
          <div className="grid grid-cols-3 gap-4 text-left">
            {/* Best */}
            <div>
              <div className="text-xl font-bold text-emerald-400">{minLatency} ms</div>
              <span className="text-xs text-neutral-400">Best</span>
            </div>
            {/* Average */}
            <div className="text-center">
              <div className="text-xl font-bold text-blue-400">{avgLatency} ms</div>
              <span className="text-xs text-neutral-400">Average</span>
            </div>
            {/* Peak */}
            <div className="text-right">
              <div className="text-xl font-bold text-white">{maxLatency} ms</div>
              <span className="text-xs text-neutral-400">Peak</span>
            </div>
          </div>

          {/* Latency Visual Range Bar */}
          <div className="relative w-full h-2 bg-neutral-900 rounded-full mt-4 overflow-visible flex items-center">
            <div
              className="absolute h-1.5 bg-blue-600 rounded-full"
              style={{
                left: `${bestPercent}%`,
                right: `${100 - peakPercent}%`,
              }}
            />
            {/* Best indicator line (green) */}
            <div
              className="absolute h-4 w-[3px] bg-emerald-400 rounded"
              style={{ left: `${bestPercent}%` }}
              title={`Best: ${minLatency} ms`}
            />
            {/* Average indicator line (blue) */}
            <div
              className="absolute h-4 w-[3px] bg-blue-400 rounded"
              style={{ left: `${avgPercent}%` }}
              title={`Average: ${avgLatency} ms`}
            />
            {/* Peak indicator line (white) */}
            <div
              className="absolute h-4 w-[3px] bg-white rounded"
              style={{ left: `${peakPercent}%` }}
              title={`Peak: ${maxLatency} ms`}
            />
          </div>
        </section>

        {/* Spring Boot Actuator Subsystem Health Component */}
        <ActuatorHealthView rawDetails={checkResults[0]?.errorMessage || null} />

        {/* ExecutionHistoryTable */}
        <section
          className="bg-[#15161a] border border-[#23252c] rounded-xl p-5 shadow-sm"
          data-purpose="execution-history-table"
        >
          {/* Header & Filter Tabs */}
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <div>
              <h2 className="text-sm font-bold text-neutral-100">Execution history</h2>
              <p className="text-xs text-neutral-400">Log of automated health checks</p>
            </div>
            {/* Status Filter Tabs */}
            <div className="flex items-center bg-[#1b1c22] p-0.5 rounded-lg border border-neutral-800 text-xs">
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  statusFilter === 'ALL'
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('UP')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  statusFilter === 'UP'
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                Up
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('DOWN')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  statusFilter === 'DOWN'
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                Down
              </button>
            </div>
          </div>

          {/* Check Runs List */}
          {filteredChecks.length === 0 ? (
            <div className="py-12 text-center text-neutral-500 text-xs">
              No checks match the current filter.
            </div>
          ) : (
            <div className="divide-y divide-neutral-800/60 font-mono">
              {filteredChecks.map((chk) => {
                const isCheckUp = chk.status === 'UP';
                const summary = formatCheckSummary(chk);
                let urlPath = '/';
                try {
                  urlPath = new URL(monitor.url).pathname || '/';
                } catch {}

                return (
                  <div
                    key={chk.id}
                    onClick={() => setSelectedCheck(chk)}
                    className="py-3 flex items-center justify-between text-xs hover:bg-[#181920]/40 rounded-lg px-2 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-4 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded font-medium text-[11px] ${
                          isCheckUp
                            ? 'bg-emerald-950/70 text-emerald-400 border border-emerald-900/40'
                            : 'bg-rose-950/70 text-rose-400 border border-rose-900/40'
                        }`}
                      >
                        {chk.status}
                      </span>
                      <span className="font-semibold text-neutral-300">
                        {monitor.httpMethod || 'GET'} {urlPath}
                      </span>
                      <span className="text-blue-400 font-medium">
                        {chk.responseTimeMs != null ? `${chk.responseTimeMs} ms` : '—'}
                      </span>
                      <span className="text-neutral-400 font-sans">
                        {new Date(chk.checkedAt).toLocaleTimeString()}
                      </span>
                      <span className="text-neutral-300 font-sans text-[11px] truncate max-w-xs">
                        {summary.label}
                      </span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCheck(chk);
                      }}
                      className="px-3 py-1 rounded bg-[#1f2026] hover:bg-[#272932] text-neutral-300 font-medium border border-neutral-700/60 transition-colors text-xs font-sans flex items-center gap-1.5"
                      type="button"
                    >
                      <Eye className="w-3.5 h-3.5 text-neutral-400" />
                      <span>Inspect</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          <div className="flex items-center justify-center gap-3 pt-6 pb-2 text-xs text-neutral-400">
            <button
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              aria-label="Previous Page"
              className="p-1.5 rounded-lg bg-[#1a1b22] hover:bg-[#23252e] border border-neutral-800 disabled:opacity-40 transition-colors"
              type="button"
            >
              <ChevronLeft className="w-4 h-4 text-neutral-400" />
            </button>
            <span className="font-medium">Page {page + 1}</span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={checkResults.length < 25}
              aria-label="Next Page"
              className="p-1.5 rounded-lg bg-[#1a1b22] hover:bg-[#23252e] border border-neutral-800 disabled:opacity-40 transition-colors"
              type="button"
            >
              <ChevronRight className="w-4 h-4 text-neutral-400" />
            </button>
          </div>
        </section>
      </div>

      {/* Modals */}
      {isEditOpen && (
        <EditMonitorModal
          monitor={monitor}
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          onSuccess={() => {
            loadMonitorData();
          }}
        />
      )}

      {isNotifOpen && (
        <NotificationSettingsModal
          monitorId={monitor.id}
          monitorName={monitor.name}
          isOpen={isNotifOpen}
          onClose={() => setIsNotifOpen(false)}
        />
      )}

      {selectedCheck && (
        <RequestDetailsModal
          check={selectedCheck}
          monitor={monitor}
          isOpen={!!selectedCheck}
          onClose={() => setSelectedCheck(null)}
        />
      )}
    </AppLayout>
  );
}
