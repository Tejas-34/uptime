'use client';

import { useState, useEffect } from 'react';
import { notifications } from '@/lib/api';
import { X, Bell, AlertCircle, Loader2, Check, Mail } from 'lucide-react';

interface NotificationSettingsModalProps {
  monitorId: string;
  monitorName: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function NotificationSettingsModal({
  monitorId,
  monitorName,
  isOpen,
  onClose,
}: NotificationSettingsModalProps) {
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [notifyOnDown, setNotifyOnDown] = useState(true);
  const [notifyOnRecovery, setNotifyOnRecovery] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen && monitorId) {
      loadSettings();
    }
  }, [isOpen, monitorId]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const data = await notifications.get(monitorId);
      setEmailEnabled(data.emailEnabled);
      setNotifyOnDown(data.notifyOnDown);
      setNotifyOnRecovery(data.notifyOnRecovery);
      setError(null);
    } catch (err: any) {
      setError('Could not load notification settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    setSavedSuccess(false);

    try {
      await notifications.update(monitorId, {
        emailEnabled,
        notifyOnDown,
        notifyOnRecovery,
      });
      setSavedSuccess(true);
      setTimeout(() => {
        onClose();
      }, 700);
    } catch (err: any) {
      setError(err.message || 'Failed to update notification settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#161b22] border border-[#21262d] p-6 sm:p-7 shadow-2xl text-slate-100">
        <div className="flex items-start justify-between pb-4 border-b border-[#21262d]">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-sm">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Notification Settings</h2>
              <p className="text-xs text-slate-400 mt-0.5 truncate max-w-xs">{monitorName}</p>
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

        {loading ? (
          <div className="py-16 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="mt-5 space-y-4">
            {/* Master Toggle */}
            <div
              onClick={() => setEmailEnabled(!emailEnabled)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                emailEnabled
                  ? 'bg-blue-950/30 border-blue-600/40'
                  : 'bg-[#0d1117] border-[#21262d]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    emailEnabled ? 'bg-blue-600 text-white' : 'bg-[#21262d] text-slate-400'
                  }`}
                >
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Email Notifications</p>
                  <p className="text-xs text-slate-400">Send alerts directly to your account email</p>
                </div>
              </div>
              <div
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                  emailEnabled ? 'bg-blue-600' : 'bg-[#21262d]'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    emailEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </div>
            </div>

            {/* Individual Triggers */}
            <div
              className={`space-y-3 transition-opacity ${
                emailEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'
              }`}
            >
              <div
                onClick={() => emailEnabled && setNotifyOnDown(!notifyOnDown)}
                className="p-3.5 rounded-xl bg-[#0d1117] border border-[#21262d] hover:border-slate-700 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm" />
                  <div>
                    <p className="text-xs font-semibold text-slate-200">Notify when Monitor goes DOWN</p>
                    <p className="text-[11px] text-slate-400">Sent on initial HTTP error or timeout</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notifyOnDown}
                  onChange={(e) => setNotifyOnDown(e.target.checked)}
                  className="w-4 h-4 rounded bg-[#161b22] border-[#21262d] text-blue-600 focus:ring-0 cursor-pointer"
                />
              </div>

              <div
                onClick={() => emailEnabled && setNotifyOnRecovery(!notifyOnRecovery)}
                className="p-3.5 rounded-xl bg-[#0d1117] border border-[#21262d] hover:border-slate-700 flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm" />
                  <div>
                    <p className="text-xs font-semibold text-slate-200">Notify when Monitor RECOVERS</p>
                    <p className="text-[11px] text-slate-400">Sent immediately upon healthy response recovery</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notifyOnRecovery}
                  onChange={(e) => setNotifyOnRecovery(e.target.checked)}
                  className="w-4 h-4 rounded bg-[#161b22] border-[#21262d] text-blue-600 focus:ring-0 cursor-pointer"
                />
              </div>
            </div>

            <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#21262d]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#21262d] hover:bg-[#282e38] text-slate-300 border border-[#2d333b] text-xs font-medium transition-colors cursor-pointer"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {savedSuccess && <Check className="w-3.5 h-3.5 text-emerald-300" />}
                <span>{savedSuccess ? 'Preferences Saved!' : 'Save Preferences'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
