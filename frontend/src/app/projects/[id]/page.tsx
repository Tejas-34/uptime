'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import HealthGauge from '@/components/HealthGauge';
import LatencySparkline from '@/components/LatencySparkline';
import Badge from '@/components/ui/Badge';
import CreateMonitorModal from '@/components/CreateMonitorModal';
import { useAuth } from '@/lib/auth-context';
import {
  projects as projectsApi,
  monitors as monitorsApi,
  statistics,
  Project,
  Monitor,
  UptimeStatistics,
} from '@/lib/api';
import {
  MoreHorizontal,
  Plus,
  Globe,
  Server,
  Activity,
  Layers,
  Trash2,
  Edit2,
} from 'lucide-react';

export default function ProjectOverviewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, hasPermission } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [monitorList, setMonitorList] = useState<Monitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UP' | 'DOWN' | 'PAUSED'>('ALL');
  const [isCreateMonitorOpen, setIsCreateMonitorOpen] = useState(false);
  const [avgLatency, setAvgLatency] = useState(142);
  const [sparklinePoints, setSparklinePoints] = useState<number[]>([]);
  const [showProjectMenu, setShowProjectMenu] = useState(false);

  const canCreate = hasPermission('CREATE');
  const canDelete = hasPermission('DELETE');

  const fetchProjectData = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [projData, monsData] = await Promise.all([
        projectsApi.get(id),
        monitorsApi.list(id),
      ]);
      setProject(projData);
      setMonitorList(monsData);

      // Load latency metrics from first monitor if available
      if (monsData.length > 0) {
        try {
          const stats = await statistics.get(monsData[0].id);
          const stat24h = stats.find((s) => s.period === '24h');
          if (stat24h) {
            setAvgLatency(stat24h.avgResponseTimeMs || 142);
            setSparklinePoints([
              stat24h.minResponseTimeMs || 80,
              stat24h.avgResponseTimeMs || 140,
              (stat24h.avgResponseTimeMs || 140) * 1.1,
              stat24h.maxResponseTimeMs || 300,
              stat24h.avgResponseTimeMs || 140,
            ]);
          }
        } catch (e) {
          // Fallback to default sparkline
        }
      }
    } catch (err: any) {
      console.error('Failed to load project details:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProjectData();
  }, [fetchProjectData]);

  const handleDeleteProject = async () => {
    if (!id || !project) return;
    if (confirm(`Are you sure you want to delete project "${project.name}" and all its monitors?`)) {
      try {
        await projectsApi.delete(id);
        router.push('/dashboard');
      } catch (err: any) {
        alert(err.message || 'Failed to delete project');
      }
    }
  };

  const operationalCount = monitorList.filter((m) => m.currentStatus === 'UP').length;
  const degradedCount = monitorList.filter((m) => m.currentStatus === 'DOWN').length;
  const pausedCount = monitorList.filter((m) => m.currentStatus === 'PAUSED').length;

  const totalMonitors = monitorList.length;
  const healthScore =
    totalMonitors === 0
      ? 100
      : Math.round((operationalCount / Math.max(1, totalMonitors - pausedCount)) * 100);

  const filteredMonitors = monitorList.filter((m) => {
    if (statusFilter === 'ALL') return true;
    return m.currentStatus === statusFilter;
  });

  const projectInitial = project?.name ? project.name[0].toUpperCase() : 'P';

  return (
    <AppLayout activeProjectId={id}>
      {/* TopBar */}
      <header className="flex items-center justify-between">
        {/* Breadcrumb and Project Title */}
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#1d4ed8] text-white flex items-center justify-center text-lg font-bold shadow-md shadow-blue-900/30">
            {projectInitial}
          </div>
          <div>
            <nav
              aria-label="Breadcrumb"
              className="text-xs text-[#717b8f] flex items-center gap-1 font-medium mb-0.5"
            >
              <Link href="/dashboard" className="hover:text-white transition-colors">
                Projects
              </Link>
              <span>/</span>
              <span className="text-[#a0abbd]">{project?.name || 'Project'}</span>
            </nav>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-white leading-none">
                {project?.name || 'Loading...'}
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#0f2e1b] text-[#22c55e] border border-green-700/30">
                Live
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 relative">
          {canDelete && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowProjectMenu(!showProjectMenu)}
                className="p-2 rounded-xl bg-[#181a22] hover:bg-[#20232c] border border-[#262935] text-[#9ca3af] hover:text-white transition-colors cursor-pointer"
                title="Options"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {showProjectMenu && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl bg-[#161b22] border border-[#21262d] shadow-xl py-1 z-20">
                  <button
                    type="button"
                    onClick={handleDeleteProject}
                    className="w-full text-left px-4 py-2 text-xs text-rose-400 hover:bg-rose-950/40 flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Project</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* New Monitor Button with usage quota indicator */}
          {canCreate && (
            <button
              type="button"
              onClick={() => setIsCreateMonitorOpen(true)}
              disabled={totalMonitors >= 3}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#181a22] hover:bg-[#222530] border border-[#2b2f3d] text-sm font-semibold text-white transition-all shadow-sm disabled:opacity-40 cursor-pointer"
            >
              <span>New monitor</span>
              <span className="text-xs font-semibold text-[#8b95a5] pl-1 border-l border-zinc-700/60">
                {totalMonitors}/3
              </span>
            </button>
          )}
        </div>
      </header>

      {/* HeroBanner */}
      <section
        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0d2757] via-[#0c224a] to-[#0a1b38] border border-[#1b3d75]/60 p-6 flex items-center justify-between shadow-lg"
        data-purpose="hero-alert-banner"
      >
        <div className="max-w-xl space-y-1.5 z-10">
          <h2 className="text-lg font-semibold text-white tracking-tight">
            {operationalCount} of {totalMonitors} monitors operational
          </h2>
          <p className="text-sm text-[#93c5fd] font-normal leading-relaxed">
            {degradedCount > 0
              ? `${degradedCount} monitor is down or degraded. Review recent health check alerts below.`
              : 'All monitored endpoints are healthy and meeting response time SLAs.'}
          </p>
        </div>

        {/* Network status illustration */}
        <div className="relative w-56 h-24 hidden md:flex items-center justify-center shrink-0 pr-4">
          <svg className="w-48 h-20 text-blue-400/80" fill="none" viewBox="0 0 200 80">
            <path
              d="M60 42 C60 30, 75 22, 90 26 C96 16, 114 16, 122 25 C132 23, 142 31, 140 42 C142 50, 132 54, 122 54 L68 54 C58 54, 52 48, 60 42 Z"
              fill="#142138"
              stroke="#334d75"
              strokeWidth="2"
            />
            <line stroke="#2563eb" strokeDasharray="2 2" strokeWidth="1.5" x1="80" x2="80" y1="54" y2="66" />
            <line stroke="#2563eb" strokeDasharray="2 2" strokeWidth="1.5" x1="102" x2="102" y1="54" y2="66" />
            <line stroke="#2563eb" strokeDasharray="2 2" strokeWidth="1.5" x1="124" x2="124" y1="54" y2="66" />
            <rect fill="#1e3a5f" height="7" rx="3" stroke="#3b82f6" strokeWidth="1" width="12" x="74" y="66" />
            <circle cx="80" cy="69.5" fill="#60a5fa" r="1.5" />
            <rect fill="#1e3a5f" height="7" rx="3" stroke="#3b82f6" strokeWidth="1" width="12" x="96" y="66" />
            <circle cx="102" cy="69.5" fill="#60a5fa" r="1.5" />
            <rect
              fill={degradedCount > 0 ? '#3b2d18' : '#1e3a5f'}
              height="7"
              rx="3"
              stroke={degradedCount > 0 ? '#d97706' : '#3b82f6'}
              strokeWidth="1"
              width="12"
              x="118"
              y="66"
            />
            <circle
              cx="124"
              cy="69.5"
              fill={degradedCount > 0 ? '#f59e0b' : '#60a5fa'}
              r="1.5"
            />
            <path
              d="M148 40 L158 40 L163 32 L168 47 L173 36 L178 40 L188 40"
              stroke="#60a5fa"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
            />
          </svg>
        </div>
      </section>

      {/* Metrics & Telemetry Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* API Health Meter Card */}
        <div
          className="lg:col-span-4 bg-[#14161c] border border-[#20232c] rounded-2xl p-5 flex flex-col justify-between"
          data-purpose="api-health-meter"
        >
          <div>
            <h3 className="text-sm font-medium text-[#c5cdd9]">API health meter</h3>
          </div>
          <div className="flex flex-col items-center justify-center my-3 relative">
            <HealthGauge score={healthScore} size="md" />
          </div>
          <div className="text-center pt-2">
            <span className="text-xs text-[#6e7787]">Real-time telemetry</span>
          </div>
        </div>

        {/* Overview Stats + Latency Chart Column */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* 3 Status Count Cards */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-[#14161c] border border-[#20232c] rounded-2xl p-4">
              <span className="text-xs font-medium text-[#8d97a8]">Operational</span>
              <p className="text-2xl font-bold text-white mt-1">{operationalCount}</p>
            </div>
            <div className="bg-[#14161c] border border-[#20232c] rounded-2xl p-4">
              <span className="text-xs font-medium text-[#8d97a8]">Degraded</span>
              <p className="text-2xl font-bold text-white mt-1">{degradedCount}</p>
            </div>
            <div className="bg-[#14161c] border border-[#20232c] rounded-2xl p-4">
              <span className="text-xs font-medium text-[#8d97a8]">Paused</span>
              <p className="text-2xl font-bold text-white mt-1">{pausedCount}</p>
            </div>
          </div>

          {/* Latency Chart Card */}
          <div
            className="bg-[#14161c] border border-[#20232c] rounded-2xl p-5 flex-1 flex flex-col justify-between"
            data-purpose="latency-chart-card"
          >
            <LatencySparkline
              dataPoints={sparklinePoints}
              avgLatencyMs={avgLatency}
            />
          </div>
        </div>
      </section>

      {/* Monitors List Table */}
      <section
        className="bg-[#14161c] border border-[#20232c] rounded-2xl overflow-hidden shadow-sm"
        data-purpose="monitors-table-container"
      >
        {/* Section Header & Filter Tabs */}
        <div className="p-5 flex items-center justify-between border-b border-[#20232c]">
          <h3 className="text-base font-semibold text-white tracking-tight">Monitors</h3>
          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 text-xs font-medium">
            {(['ALL', 'UP', 'DOWN', 'PAUSED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-[#14366d] text-blue-200 font-semibold shadow-sm'
                    : 'text-[#7c879a] hover:text-white'
                }`}
              >
                {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Monitor Row Items List */}
        {filteredMonitors.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs">
            {totalMonitors === 0
              ? 'No monitors created yet in this project. Click "New monitor" to add one.'
              : 'No monitors match the selected filter.'}
          </div>
        ) : (
          <div className="divide-y divide-[#1e212b]">
            {filteredMonitors.map((mon) => {
              const isUp = mon.currentStatus === 'UP';
              const isDown = mon.currentStatus === 'DOWN';

              let iconBg = 'bg-[#0f274a] text-blue-400 border-blue-900/40';
              let badgeVariant: 'up' | 'down' | 'paused' = 'paused';

              if (isUp) {
                iconBg = 'bg-[#0e3020] text-emerald-400 border-emerald-900/40';
                badgeVariant = 'up';
              } else if (isDown) {
                iconBg = 'bg-[#39240c] text-amber-500 border-amber-900/40';
                badgeVariant = 'down';
              }

              return (
                <Link
                  key={mon.id}
                  href={`/monitors/${mon.id}`}
                  className="p-4 px-5 flex items-center justify-between hover:bg-[#181b23]/70 transition-colors group"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${iconBg}`}
                    >
                      <Globe className="w-5 h-5" />
                    </div>
                    <div className="truncate">
                      <h4 className="text-sm font-semibold text-white group-hover:text-blue-400 transition-colors truncate leading-tight">
                        {mon.name}
                      </h4>
                      <p className="text-xs text-[#717b8f] mt-0.5 truncate">{mon.url}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-8 md:gap-12 shrink-0">
                    <Badge variant={badgeVariant}>
                      {mon.currentStatus === 'UP'
                        ? 'Up'
                        : mon.currentStatus === 'DOWN'
                        ? 'Down'
                        : 'Paused'}
                    </Badge>
                    <div className="text-right w-20 hidden sm:block">
                      <p className="text-sm font-semibold text-white">
                        {mon.enabled ? '99.9%' : '0%'}
                      </p>
                      <p className="text-[11px] text-[#717b8f]">uptime</p>
                    </div>
                    <div className="text-right w-20 hidden sm:block">
                      <p className="text-sm font-semibold text-white">
                        {mon.intervalSeconds}s
                      </p>
                      <p className="text-[11px] text-[#717b8f]">interval</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Create Monitor Modal */}
      <CreateMonitorModal
        isOpen={isCreateMonitorOpen}
        onClose={() => setIsCreateMonitorOpen(false)}
        onSuccess={() => {
          setIsCreateMonitorOpen(false);
          fetchProjectData();
        }}
        preselectedProjectId={id}
      />
    </AppLayout>
  );
}
