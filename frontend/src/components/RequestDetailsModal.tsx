'use client';

import { useState } from 'react';
import { CheckResult, Monitor } from '@/lib/api';
import {
  X,
  CheckCircle2,
  XCircle,
  Clock,
  Globe,
  Copy,
  Check,
  Code2,
  FileText,
  AlertCircle,
  ExternalLink,
  Layers,
  Sparkles,
  Zap,
} from 'lucide-react';

interface RequestDetailsModalProps {
  check: CheckResult | null;
  monitor: Monitor;
  isOpen: boolean;
  onClose: () => void;
}

export default function RequestDetailsModal({
  check,
  monitor,
  isOpen,
  onClose,
}: RequestDetailsModalProps) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'formatted' | 'raw'>('formatted');

  if (!isOpen || !check) return null;

  const isUp = check.status === 'UP';
  const rawBody = check.errorMessage || '';

  // Determine payload type
  let isJson = false;
  let parsedJson: any = null;
  let isHtml = false;

  const trimmed = rawBody.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      parsedJson = JSON.parse(trimmed);
      isJson = true;
    } catch {
      isJson = false;
    }
  }

  if (!isJson && (trimmed.toLowerCase().startsWith('<!doctype') || trimmed.toLowerCase().startsWith('<html') || trimmed.includes('<body'))) {
    isHtml = true;
  }

  const copyPayload = () => {
    navigator.clipboard.writeText(rawBody || 'No payload data');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyUrl = () => {
    navigator.clipboard.writeText(monitor.url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#16171b] border border-[#23252a] shadow-2xl overflow-hidden text-neutral-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#23252a] bg-[#111215]">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border shadow-sm ${
                isUp
                  ? 'bg-emerald-950/40 border-emerald-800/40 text-emerald-400'
                  : 'bg-rose-950/40 border-rose-800/40 text-rose-400'
              }`}
            >
              {isUp ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Request & Response Telemetry
                </h2>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                    isUp
                      ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/40'
                      : 'bg-rose-950/80 text-rose-400 border border-rose-800/40'
                  }`}
                >
                  {check.status}
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5 flex items-center gap-2">
                <span>Checked on {new Date(check.checkedAt).toLocaleString()}</span>
                <span>•</span>
                <span className="font-mono">ID #{check.id}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-[#1f2026] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
          {/* Quick Metrics Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-[#111215] border border-[#23252a]">
              <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Method</span>
              <p className="text-sm font-bold text-white mt-1 flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-blue-900/60 text-blue-400 text-[11px] font-mono">
                  {monitor.httpMethod || 'GET'}
                </span>
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#111215] border border-[#23252a]">
              <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">HTTP Status</span>
              <p className="text-sm font-bold text-white mt-1">
                {check.httpStatus ? (
                  <span className={`font-mono ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                    HTTP {check.httpStatus}
                  </span>
                ) : (
                  <span className="text-neutral-500">N/A</span>
                )}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#111215] border border-[#23252a]">
              <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Latency</span>
              <p className="text-sm font-bold text-blue-400 mt-1 font-mono tabular-nums flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" />
                {check.responseTimeMs != null ? `${check.responseTimeMs} ms` : '—'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#111215] border border-[#23252a]">
              <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Payload Type</span>
              <p className="text-sm font-bold text-neutral-300 mt-1 truncate">
                {isJson ? 'JSON (Actuator)' : isHtml ? 'HTML Document' : rawBody ? 'Text Message' : 'Empty OK'}
              </p>
            </div>
          </div>

          {/* Request Specification Card */}
          <div className="rounded-xl border border-[#23252a] bg-[#111215] p-4 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-[#23252a] mb-3">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-300 uppercase tracking-wider">
                <Globe className="w-4 h-4 text-blue-400" />
                <span>Outbound Request</span>
              </div>
              <button
                onClick={copyUrl}
                className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium transition-colors"
                title="Copy target URL"
              >
                <Copy className="w-3 h-3" />
                <span>Copy URL</span>
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-start gap-2">
                <span className="text-neutral-400 w-24 shrink-0 font-medium">Target URL:</span>
                <span className="font-mono text-neutral-200 break-all select-all font-semibold">
                  {monitor.url}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-neutral-400 w-24 shrink-0 font-medium">Expected Code:</span>
                <span className="font-mono text-neutral-300">HTTP {monitor.expectedStatusCode}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-neutral-400 w-24 shrink-0 font-medium">Timeout:</span>
                <span className="font-mono text-neutral-300">{monitor.timeoutMs} ms</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-neutral-400 w-24 shrink-0 font-medium">User-Agent:</span>
                <span className="font-mono text-neutral-300">UptimeMonitor/1.0</span>
              </div>
            </div>
          </div>

          {/* Response Payload & Details Card */}
          <div className="rounded-xl border border-[#23252a] bg-[#111215] p-4 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-[#23252a] mb-3">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-300 uppercase tracking-wider">
                <Code2 className="w-4 h-4 text-blue-400" />
                <span>Response Body & Message</span>
                {rawBody && (
                  <span className="text-[10px] text-neutral-400 font-normal font-mono">
                    ({Math.round(rawBody.length / 1024)} KB)
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isJson && (
                  <div className="flex rounded-lg bg-[#1a1c22] p-0.5 text-[11px] font-semibold border border-[#23252a]">
                    <button
                      onClick={() => setActiveTab('formatted')}
                      className={`px-2.5 py-0.5 rounded-md transition-colors ${
                        activeTab === 'formatted' ? 'bg-[#23252a] text-white shadow-sm' : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      Parsed JSON
                    </button>
                    <button
                      onClick={() => setActiveTab('raw')}
                      className={`px-2.5 py-0.5 rounded-md transition-colors ${
                        activeTab === 'raw' ? 'bg-[#23252a] text-white shadow-sm' : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      Raw
                    </button>
                  </div>
                )}

                {rawBody && (
                  <button
                    onClick={copyPayload}
                    className="p-1.5 rounded-lg border border-[#23252a] bg-[#1a1c22] hover:bg-[#23252a] text-neutral-300 hover:text-white transition-colors flex items-center gap-1 text-xs"
                    title="Copy full payload"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span className="text-[11px] font-medium">{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
            </div>

            {!rawBody ? (
              <div className="p-6 text-center text-neutral-500 text-xs">
                <p>No response body content returned for this request.</p>
                <p className="text-[11px] text-neutral-500 mt-1">HTTP status code check succeeded with clean 200 OK.</p>
              </div>
            ) : isJson && activeTab === 'formatted' ? (
              <div className="max-h-72 overflow-y-auto rounded-xl bg-[#0c0d0e] border border-[#23252a] text-neutral-200 p-4 font-mono text-xs leading-relaxed">
                <pre>{JSON.stringify(parsedJson, null, 2)}</pre>
              </div>
            ) : isHtml ? (
              <div className="space-y-2">
                <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-800/40 text-amber-300 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                  <span>
                    Received full HTML document from target endpoint ({Math.round(rawBody.length / 1024)} KB). Previewing response code below:
                  </span>
                </div>
                <div className="max-h-72 overflow-y-auto rounded-xl bg-[#0c0d0e] border border-[#23252a] text-neutral-300 p-4 font-mono text-xs leading-relaxed select-all">
                  <pre className="whitespace-pre-wrap break-all">{rawBody.slice(0, 5000)}{rawBody.length > 5000 ? `\n\n... [Truncated ${rawBody.length - 5000} characters. Click 'Copy' above for full source]` : ''}</pre>
                </div>
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto rounded-xl bg-[#0c0d0e] border border-[#23252a] p-4 font-mono text-xs text-neutral-200 whitespace-pre-wrap break-words">
                {rawBody}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[#23252a] bg-[#111215]">
          <span className="text-xs text-neutral-400">
            Target: <strong className="text-neutral-200">{monitor.name}</strong> ({monitor.url})
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#1f2026] hover:bg-[#272932] text-white text-xs font-semibold border border-neutral-700/60 transition-colors"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
}
