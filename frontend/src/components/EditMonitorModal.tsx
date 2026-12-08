'use client';

import { useState, useEffect } from 'react';
import { monitors, projects, Monitor, Project, UpdateMonitorRequest } from '@/lib/api';
import { X, AlertCircle, Loader2, Settings2, Folder } from 'lucide-react';

interface EditMonitorModalProps {
  monitor: Monitor;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditMonitorModal({
  monitor,
  isOpen,
  onClose,
  onSuccess,
}: EditMonitorModalProps) {
  const [projectId, setProjectId] = useState<string>(monitor.projectId || '');
  const [projectList, setProjectList] = useState<Project[]>([]);
  const [name, setName] = useState(monitor.name);
  const [url, setUrl] = useState(monitor.url);
  const [httpMethod, setHttpMethod] = useState(monitor.httpMethod);
  const [expectedStatusCode, setExpectedStatusCode] = useState(monitor.expectedStatusCode);
  const [intervalSeconds, setIntervalSeconds] = useState(monitor.intervalSeconds);
  const [timeoutMs, setTimeoutMs] = useState(monitor.timeoutMs);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName(monitor.name);
      setUrl(monitor.url);
      setHttpMethod(monitor.httpMethod);
      setExpectedStatusCode(monitor.expectedStatusCode);
      setIntervalSeconds(monitor.intervalSeconds);
      setTimeoutMs(monitor.timeoutMs);
      setProjectId(monitor.projectId || '');
      projects.list().then(setProjectList).catch(console.error);
    }
  }, [isOpen, monitor]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload: UpdateMonitorRequest = {
        projectId: projectId || undefined,
        name: name.trim(),
        url: url.trim(),
        httpMethod,
        expectedStatusCode: Number(expectedStatusCode),
        intervalSeconds: Number(intervalSeconds),
        timeoutMs: Number(timeoutMs),
      };

      await monitors.update(monitor.id, payload);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to update monitor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl rounded-2xl bg-[#161b22] border border-[#21262d] p-6 sm:p-7 shadow-2xl text-slate-100">
        <div className="flex items-start justify-between pb-4 border-b border-[#21262d]">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-sm">
              <Settings2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Edit Monitor</h2>
              <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xs">{monitor.name}</p>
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

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-950/40 border border-rose-800/50 flex items-start gap-2.5 text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {projectList.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Folder className="w-3.5 h-3.5 text-blue-400" />
                Project
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#0d1117] border border-[#21262d] rounded-lg text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                {projectList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Monitor Name *
            </label>
            <input
              type="text"
              required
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
                className="w-full px-3.5 py-2 bg-[#0d1117] border border-[#21262d] rounded-lg text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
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
                Expected Status
              </label>
              <input
                type="number"
                required
                min="100"
                max="599"
                value={expectedStatusCode}
                onChange={(e) => setExpectedStatusCode(Number(e.target.value))}
                className="w-full px-3.5 py-2 bg-[#0d1117] border border-[#21262d] rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Check Interval
              </label>
              <select
                value={intervalSeconds}
                onChange={(e) => setIntervalSeconds(Number(e.target.value))}
                className="w-full px-3.5 py-2 bg-[#0d1117] border border-[#21262d] rounded-lg text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="15">Every 15s</option>
                <option value="30">Every 30s</option>
                <option value="60">Every 1m</option>
                <option value="300">Every 5m</option>
                <option value="600">Every 10m</option>
              </select>
            </div>

            <div>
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
                className="w-full px-3.5 py-2 bg-[#0d1117] border border-[#21262d] rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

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
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
