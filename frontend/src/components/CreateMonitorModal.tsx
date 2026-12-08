'use client';

import React, { useState } from 'react';
import { monitors, CreateMonitorRequest, Project } from '@/lib/api';
import { X, AlertCircle, Loader2, Globe, Shield, Folder } from 'lucide-react';

interface CreateMonitorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentCount?: number;
  projectsList?: Project[];
  defaultProjectId?: string;
  preselectedProjectId?: string;
}

export default function CreateMonitorModal({
  isOpen,
  onClose,
  onSuccess,
  currentCount,
  projectsList = [],
  defaultProjectId,
  preselectedProjectId,
}: CreateMonitorModalProps) {
  const effectiveProjectId = preselectedProjectId || defaultProjectId || projectsList[0]?.id || '';

  const [projectId, setProjectId] = useState(effectiveProjectId);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('https://');
  const [httpMethod, setHttpMethod] = useState('GET');
  const [expectedStatusCode, setExpectedStatusCode] = useState(200);
  const [intervalSeconds, setIntervalSeconds] = useState(60);
  const [timeoutMs, setTimeoutMs] = useState(10000);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'general' | 'advanced'>('general');

  const selectedProject = projectsList.find((p) => p.id === (projectId || effectiveProjectId));
  const isSelectedProjectFull = selectedProject ? (selectedProject.monitorCount ?? 0) >= 3 : false;

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSelectedProjectFull) {
      setError(`Project "${selectedProject?.name}" has reached the maximum of 3 monitors.`);
      return;
    }

    setLoading(true);

    try {
      const payload: CreateMonitorRequest = {
        name: name.trim(),
        url: url.trim(),
        projectId: projectId || effectiveProjectId || undefined,
        httpMethod,
        expectedStatusCode: Number(expectedStatusCode),
        intervalSeconds: Number(intervalSeconds),
        timeoutMs: Number(timeoutMs),
      };

      await monitors.create(payload);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create monitor. Ensure project quota (max 3 monitors) is not exceeded.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl rounded-2xl bg-[#161b22] border border-[#21262d] p-6 sm:p-7 shadow-2xl text-slate-100">
        {/* Modal Header */}
        <div className="flex items-start justify-between pb-4 border-b border-[#21262d]">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-sm">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Create Health Monitor</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Max quota: <span className="text-blue-400 font-semibold">3 monitors per project</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#21262d] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 mt-4 p-1 rounded-xl bg-[#0d1117] border border-[#21262d]">
          <button
            type="button"
            onClick={() => setTab('general')}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              tab === 'general'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Endpoint Configuration
          </button>
          <button
            type="button"
            onClick={() => setTab('advanced')}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              tab === 'advanced'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Timing & Frequency
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-950/40 border border-rose-800/50 flex items-start gap-2.5 text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {tab === 'general' ? (
            <>
              {projectsList.length > 0 && !preselectedProjectId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Assign to Project
                  </label>
                  <select
                    value={projectId}
                    onChange={(e) => {
                      setProjectId(e.target.value);
                      setError(null);
                    }}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#21262d] text-xs font-medium text-slate-200 bg-[#0d1117] focus:outline-none focus:border-blue-500"
                  >
                    {projectsList.map((p) => {
                      const isFull = (p.monitorCount ?? 0) >= 3;
                      return (
                        <option key={p.id} value={p.id} disabled={isFull}>
                          {p.name} ({p.monitorCount ?? 0}/3 {isFull ? '— Full' : 'monitors'})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Friendly Monitor Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Production API Health"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#0d1117] border border-[#21262d] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Endpoint URL *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://api.example.com/health"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#0d1117] border border-[#21262d] rounded-lg text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    HTTP Method
                  </label>
                  <select
                    value={httpMethod}
                    onChange={(e) => setHttpMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0d1117] border border-[#21262d] rounded-lg text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="GET">GET</option>
                    <option value="HEAD">HEAD</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Expected Status Code
                  </label>
                  <input
                    type="number"
                    required
                    min="100"
                    max="599"
                    value={expectedStatusCode}
                    onChange={(e) => setExpectedStatusCode(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#0d1117] border border-[#21262d] rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-[#0d1117] border border-[#21262d]">
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Check Frequency
                </label>
                <select
                  value={intervalSeconds}
                  onChange={(e) => setIntervalSeconds(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#161b22] border border-[#21262d] rounded-lg text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="15">Every 15s (High Frequency)</option>
                  <option value="30">Every 30s</option>
                  <option value="60">Every 1m (Standard)</option>
                  <option value="300">Every 5m</option>
                  <option value="600">Every 10m</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Automated background probe interval.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#0d1117] border border-[#21262d]">
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Timeout (ms)
                </label>
                <input
                  type="number"
                  required
                  min="1000"
                  max="30000"
                  step="1000"
                  value={timeoutMs}
                  onChange={(e) => setTimeoutMs(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#161b22] border border-[#21262d] rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
                />
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Limit before classifying check as DOWN.
                </p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#21262d]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#21262d] hover:bg-[#282e38] text-slate-300 border border-[#2d333b] text-xs font-medium transition-colors cursor-pointer"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save & Launch Monitor</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
