'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import { useAuth } from '@/lib/auth-context';
import { useTheme, Theme } from '@/lib/theme-context';
import {
  userSettings,
  projects as projectsApi,
  auth,
  Project,
  UserNotificationPreferences,
} from '@/lib/api';
import {
  Mail,
  Check,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Info,
} from 'lucide-react';

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Email Notification Preferences State
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [notifyOnDown, setNotifyOnDown] = useState(true);
  const [notifyOnRecovery, setNotifyOnRecovery] = useState(true);
  const [notifyOnSlow, setNotifyOnSlow] = useState(true);
  const [slowThresholdMs, setSlowThresholdMs] = useState(2000);
  const [repeatReminder, setRepeatReminder] = useState('1h');
  const [mutedProjectIds, setMutedProjectIds] = useState<string[]>([]);

  // Project List
  const [projectList, setProjectList] = useState<Project[]>([]);

  // Test Email State
  const [testingEmail, setTestingEmail] = useState(false);
  const [testResult, setTestResult] = useState<{ status: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      loadSettings();
    }
  }, [user]);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const [prefs, projs] = await Promise.all([
        userSettings.getNotifications().catch(() => null),
        projectsApi.list().catch(() => []),
      ]);

      if (prefs) {
        setEmailEnabled(prefs.emailEnabled);
        setNotifyOnDown(prefs.notifyOnDown);
        setNotifyOnRecovery(prefs.notifyOnRecovery);
        setNotifyOnSlow(prefs.notifyOnSlow);
        setSlowThresholdMs(prefs.slowThresholdMs || 2000);
        setRepeatReminder(prefs.repeatReminder || '1h');
        setMutedProjectIds(prefs.mutedProjectIds || []);
      }

      setProjectList(projs);
    } catch (err: any) {
      console.error('Failed to load settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setSaveError(null);
      setSaveSuccess(false);

      const payload: UserNotificationPreferences = {
        emailEnabled,
        notifyOnDown,
        notifyOnRecovery,
        notifyOnSlow,
        slowThresholdMs: Number(slowThresholdMs) || 2000,
        repeatReminder,
        mutedProjectIds,
      };

      await userSettings.updateNotifications(payload);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleProjectMute = async (projectId: string) => {
    const nextMuted = mutedProjectIds.includes(projectId)
      ? mutedProjectIds.filter((id) => id !== projectId)
      : [...mutedProjectIds, projectId];

    setMutedProjectIds(nextMuted);

    try {
      await userSettings.updateNotifications({
        emailEnabled,
        notifyOnDown,
        notifyOnRecovery,
        notifyOnSlow,
        slowThresholdMs: Number(slowThresholdMs) || 2000,
        repeatReminder,
        mutedProjectIds: nextMuted,
      });
    } catch (err: any) {
      console.error('Failed to save project mute preference:', err);
    }
  };

  const handleToggleEmailEnabled = async (enabled: boolean) => {
    setEmailEnabled(enabled);
    try {
      await userSettings.updateNotifications({
        emailEnabled: enabled,
        notifyOnDown,
        notifyOnRecovery,
        notifyOnSlow,
        slowThresholdMs: Number(slowThresholdMs) || 2000,
        repeatReminder,
        mutedProjectIds,
      });
    } catch (err: any) {
      console.error('Failed to save email enabled preference:', err);
    }
  };

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    setTestResult(null);
    try {
      const res = await auth.sendTestEmail();
      setTestResult({
        status: 'success',
        message: res.message || 'Test email dispatched successfully! Check your inbox.',
      });
    } catch (err: any) {
      setTestResult({
        status: 'error',
        message: err.message || 'Failed to dispatch test email. Please check your SMTP configuration.',
      });
    } finally {
      setTestingEmail(false);
    }
  };

  // Mask user email for privacy like in UI template (e.g., 22f1••••@ds.study.iitm.ac.in)
  const maskEmail = (email?: string) => {
    if (!email) return 'your-account@domain.com';
    const atIndex = email.indexOf('@');
    if (atIndex <= 4) return email;
    return `${email.substring(0, 4)}••••${email.substring(atIndex)}`;
  };

  // Build the dynamic summary message
  const getSummaryText = () => {
    if (!emailEnabled) {
      return 'Email notifications are turned off. You will not receive email alerts for any monitor events.';
    }

    const triggers: string[] = [];
    if (notifyOnDown) {
      const reminderLabel =
        repeatReminder === '15m'
          ? '15 minutes'
          : repeatReminder === '30m'
          ? '30 minutes'
          : repeatReminder === '1h'
          ? '1 hour'
          : repeatReminder === '2h'
          ? '2 hours'
          : repeatReminder === '6h'
          ? '6 hours'
          : 'never';

      if (repeatReminder !== 'never') {
        triggers.push(`You get an email when a monitor goes DOWN, then a reminder every ${reminderLabel} until it recovers.`);
      } else {
        triggers.push('You get an email when a monitor goes DOWN.');
      }
    }

    if (notifyOnRecovery) {
      triggers.push('You get another when it recovers.');
    }

    if (notifyOnSlow) {
      triggers.push(`A slow-response email is sent when latency stays above ${slowThresholdMs} ms.`);
    }

    const mutedNames = projectList
      .filter((p) => mutedProjectIds.includes(p.id))
      .map((p) => p.name);

    let mutedText = '';
    if (mutedNames.length > 0) {
      mutedText = ` Muted projects: ${mutedNames.join(', ')}.`;
    } else {
      mutedText = ' No projects are currently muted.';
    }

    return (triggers.join(' ') || 'No triggers enabled.') + mutedText;
  };

  const getProjectBadgeColor = (index: number) => {
    const colors = [
      'bg-blue-600/20 text-blue-400 border-blue-500/30',
      'bg-purple-600/20 text-purple-400 border-purple-500/30',
      'bg-emerald-600/20 text-emerald-400 border-emerald-500/30',
      'bg-amber-600/20 text-amber-400 border-amber-500/30',
    ];
    return colors[index % colors.length];
  };

  if (authLoading || (loading && !user)) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      {/* Top Header Bar */}
      <div className="flex items-center justify-between pb-6 border-b border-slate-800/80 mb-2 max-w-4xl">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Settings</h1>
          <p className="text-sm text-slate-400 mt-1">Email notifications and appearance.</p>
        </div>

        {/* Save Changes Button */}
        <div className="flex items-center gap-3">
          {saveSuccess && (
            <span className="text-xs text-emerald-400 font-medium flex items-center gap-1.5 animate-in fade-in">
              <Check className="w-4 h-4 text-emerald-400" />
              Settings saved
            </span>
          )}
          {saveError && (
            <span className="text-xs text-rose-400 font-medium flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-400" />
              {saveError}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-500/40 text-sm font-medium rounded-lg shadow-sm shadow-emerald-600/20 transition active:scale-95 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 text-white animate-spin" />
            ) : (
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            <span>{saving ? 'Saving...' : 'Save changes'}</span>
          </button>
        </div>
      </div>

      {/* Content Sections Wrapper */}
      <div className="max-w-4xl space-y-6 pb-16">
        {/* BEGIN: EmailNotificationsCard */}
        <section className="bg-[#0f1420] border border-slate-800/90 rounded-xl p-6 shadow-sm" data-purpose="email-notifications-panel">
          {/* Main Email Notification Master Switch */}
          <div className="flex items-center justify-between pb-5 border-b border-slate-800/70">
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mt-0.5">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Email notifications</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Sent to your account email,{' '}
                  <span className="font-mono text-slate-300">{maskEmail(user?.email)}</span>
                </p>
              </div>
            </div>

            {/* Master Switch Toggle */}
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={emailEnabled}
                onChange={(e) => handleToggleEmailEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* Notification Triggers (When to email) */}
          <div className="py-5 border-b border-slate-800/70 space-y-4">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Send an email when</p>
            <div className="space-y-3.5">
              {/* Trigger 1: Monitor goes DOWN */}
              <label className="flex items-start gap-3 cursor-pointer group select-none">
                <div className="relative flex items-center justify-center mt-0.5">
                  <input
                    type="checkbox"
                    checked={notifyOnDown}
                    onChange={(e) => setNotifyOnDown(e.target.checked)}
                    disabled={!emailEnabled}
                    className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-blue-600 focus:ring-0 focus:ring-offset-0 cursor-pointer disabled:opacity-50"
                  />
                </div>
                <div className="text-sm">
                  <div className="font-medium text-white flex items-center gap-2">
                    <span>Monitor goes DOWN</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">When a monitor stops responding as expected.</div>
                </div>
              </label>

              {/* Trigger 2: Monitor recovers */}
              <label className="flex items-start gap-3 cursor-pointer group select-none">
                <div className="relative flex items-center justify-center mt-0.5">
                  <input
                    type="checkbox"
                    checked={notifyOnRecovery}
                    onChange={(e) => setNotifyOnRecovery(e.target.checked)}
                    disabled={!emailEnabled}
                    className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-blue-600 focus:ring-0 focus:ring-offset-0 cursor-pointer disabled:opacity-50"
                  />
                </div>
                <div className="text-sm">
                  <div className="font-medium text-white flex items-center gap-2">
                    <span>Monitor recovers</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">When a DOWN monitor is back UP.</div>
                </div>
              </label>

              {/* Trigger 3: Response is slow + threshold input */}
              <div className="flex flex-col gap-2">
                <label className="flex items-start gap-3 cursor-pointer group select-none">
                  <div className="relative flex items-center justify-center mt-0.5">
                    <input
                      type="checkbox"
                      checked={notifyOnSlow}
                      onChange={(e) => setNotifyOnSlow(e.target.checked)}
                      disabled={!emailEnabled}
                      className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-blue-600 focus:ring-0 focus:ring-offset-0 cursor-pointer disabled:opacity-50"
                    />
                  </div>
                  <div className="text-sm">
                    <div className="font-medium text-white flex items-center gap-2">
                      <span>Response is slow</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">When latency stays above your threshold.</div>
                  </div>
                </label>

                {/* Threshold Sub-option */}
                <div className="ml-7 flex items-center gap-3 text-xs text-slate-400 pt-1">
                  <span>Alert when latency stays above</span>
                  <div className="relative">
                    <input
                      type="number"
                      value={slowThresholdMs}
                      onChange={(e) => setSlowThresholdMs(Number(e.target.value))}
                      disabled={!emailEnabled || !notifyOnSlow}
                      className="w-20 px-2.5 py-1 text-center bg-slate-950 border border-slate-700/80 rounded-md text-white text-xs font-mono focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none disabled:opacity-50"
                    />
                  </div>
                  <span className="text-slate-400">ms</span>
                </div>
              </div>
            </div>
          </div>

          {/* Repeat Reminder Configuration */}
          <div className="py-5 border-b border-slate-800/70 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-white">Repeat reminder</div>
              <div className="text-xs text-slate-400 mt-0.5">Re-send while a monitor stays down.</div>
            </div>
            <div className="w-56">
              <div className="relative">
                <select
                  value={repeatReminder}
                  onChange={(e) => setRepeatReminder(e.target.value)}
                  disabled={!emailEnabled}
                  className="w-full bg-[#0b0f17] border border-slate-700/80 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500 appearance-none cursor-pointer pr-10 disabled:opacity-50"
                >
                  <option value="15m">15 minutes</option>
                  <option value="30m">30 minutes</option>
                  <option value="1h">1 hour</option>
                  <option value="2h">2 hours</option>
                  <option value="6h">6 hours</option>
                  <option value="never">Never repeat</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-slate-400">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>

          {/* Project-specific Notification Controls */}
          <div className="py-5 space-y-3">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Projects</p>
            {projectList.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No projects found.</p>
            ) : (
              <div className="space-y-3">
                {projectList.map((project, idx) => {
                  const isMuted = mutedProjectIds.includes(project.id);
                  const isEnabled = emailEnabled && !isMuted;
                  return (
                    <div key={project.id} className="flex items-center justify-between py-1.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-6 h-6 rounded border flex items-center justify-center text-xs font-semibold ${getProjectBadgeColor(
                            idx
                          )}`}
                        >
                          {project.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="text-sm font-medium text-slate-200">{project.name}</span>
                        {isMuted && (
                          <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                            Muted
                          </span>
                        )}
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={!isMuted}
                          onChange={() => toggleProjectMute(project.id)}
                          disabled={!emailEnabled}
                          className="sr-only peer"
                        />
                        <div className="w-10 h-5.5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-blue-600 disabled:opacity-50"></div>
                      </label>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Summary / Status Banner */}
          <div className="mt-2 bg-blue-950/40 border border-blue-900/50 rounded-lg p-3.5 text-xs text-blue-300 flex items-start gap-2.5 leading-relaxed">
            <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
            <div>{getSummaryText()}</div>
          </div>

          {/* Instant Test Delivery Action */}
          <div className="mt-5 pt-4 border-t border-slate-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-slate-300">Test Gmail SMTP Delivery</span>
              <p className="text-[11px] text-slate-400">
                Dispatch an instant test notification to <span className="font-mono text-slate-300">{user?.email}</span>.
              </p>
            </div>
            <button
              onClick={handleSendTestEmail}
              disabled={testingEmail}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 rounded-lg text-xs font-medium transition active:scale-95 disabled:opacity-50 self-start sm:self-auto"
            >
              {testingEmail ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>{testingEmail ? 'Sending...' : 'Send test email'}</span>
            </button>
          </div>

          {testResult && (
            <div
              className={`mt-3 p-3 rounded-lg border text-xs flex items-center gap-2 ${
                testResult.status === 'success'
                  ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-300'
                  : 'bg-rose-950/30 border-rose-800/50 text-rose-300'
              }`}
            >
              {testResult.status === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}
        </section>
        {/* END: EmailNotificationsCard */}

        {/* BEGIN: AppearanceCard */}
        <section className="bg-[#0f1420] border border-slate-800/90 rounded-xl p-6 shadow-sm" data-purpose="appearance-theme-panel">
          {/* Header */}
          <div className="mb-5">
            <h2 className="text-base font-semibold text-white">Appearance</h2>
            <p className="text-xs text-slate-400 mt-0.5">Choose how UptimeWatch looks for you.</p>
          </div>

          {/* Themes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Theme 1: Light Theme */}
            <div
              onClick={() => setTheme('light')}
              className={`cursor-pointer group rounded-xl p-3.5 transition ${
                theme === 'light'
                  ? 'border-2 border-blue-500 bg-[#0b0f17] shadow-md shadow-blue-500/10'
                  : 'border border-slate-800 bg-[#0b0f17] hover:border-slate-700'
              }`}
            >
              {/* Theme Preview Mockup */}
              <div className="aspect-[16/10] w-full rounded-lg bg-slate-100 border border-slate-200 p-2.5 flex flex-col justify-between shadow-inner">
                <div className="w-full flex items-center justify-between">
                  <div className="w-4 h-2 bg-blue-500 rounded"></div>
                  <div className="w-8 h-1.5 bg-slate-300 rounded"></div>
                </div>
                <div className="space-y-1.5 my-auto">
                  <div className="w-16 h-2 bg-slate-700 rounded-full"></div>
                  <div className="w-12 h-2 bg-blue-600 rounded-full"></div>
                </div>
                <div className="w-full h-1 bg-slate-200 rounded"></div>
              </div>

              {/* Theme Label */}
              <div className="mt-3 flex items-center justify-between px-1">
                <span className="text-sm font-medium text-slate-300">Light</span>
                {theme === 'light' && (
                  <Check className="w-4 h-4 text-blue-500" />
                )}
              </div>
            </div>

            {/* Theme 2: Dark Theme */}
            <div
              onClick={() => setTheme('dark')}
              className={`cursor-pointer group rounded-xl p-3.5 transition ${
                theme === 'dark'
                  ? 'border-2 border-blue-500 bg-[#0b0f17] shadow-md shadow-blue-500/10'
                  : 'border border-slate-800 bg-[#0b0f17] hover:border-slate-700'
              }`}
            >
              {/* Theme Preview Mockup */}
              <div className="aspect-[16/10] w-full rounded-lg bg-[#0f172a] border border-slate-800 p-2.5 flex flex-col justify-between shadow-inner">
                <div className="w-full flex items-center justify-between">
                  <div className="w-4 h-2 bg-blue-500 rounded"></div>
                  <div className="w-8 h-1.5 bg-slate-700 rounded"></div>
                </div>
                <div className="space-y-1.5 my-auto">
                  <div className="w-16 h-2 bg-slate-300 rounded-full"></div>
                  <div className="w-12 h-2 bg-blue-500 rounded-full"></div>
                </div>
                <div className="w-full h-1 bg-slate-800 rounded"></div>
              </div>

              {/* Theme Label */}
              <div className="mt-3 flex items-center justify-between px-1">
                <span className="text-sm font-medium text-slate-300">Dark</span>
                {theme === 'dark' && (
                  <Check className="w-4 h-4 text-blue-500" />
                )}
              </div>
            </div>

            {/* Theme 3: System Theme */}
            <div
              onClick={() => setTheme('system')}
              className={`cursor-pointer rounded-xl p-3.5 transition ${
                theme === 'system'
                  ? 'border-2 border-blue-500 bg-[#0b0f17] shadow-md shadow-blue-500/10'
                  : 'border border-slate-800 bg-[#0b0f17] hover:border-slate-700'
              }`}
            >
              {/* Theme Preview Mockup: Split Light & Dark */}
              <div className="aspect-[16/10] w-full rounded-lg border border-slate-700/80 overflow-hidden flex shadow-inner">
                {/* Left side (Dark) */}
                <div className="w-1/3 bg-[#0f172a] p-2 flex flex-col justify-between border-r border-slate-800">
                  <div className="w-3 h-1.5 bg-blue-500 rounded"></div>
                  <div className="space-y-1 my-auto">
                    <div className="w-4 h-1 bg-slate-600 rounded"></div>
                    <div className="w-6 h-1 bg-slate-700 rounded"></div>
                  </div>
                  <div className="w-full h-0.5 bg-slate-800 rounded"></div>
                </div>
                {/* Right side (Light) */}
                <div className="w-2/3 bg-white p-2.5 flex flex-col justify-between">
                  <div className="w-full flex justify-end">
                    <div className="w-8 h-1.5 bg-slate-200 rounded"></div>
                  </div>
                  <div className="space-y-1.5 my-auto">
                    <div className="w-14 h-2 bg-slate-700 rounded-full"></div>
                    <div className="w-10 h-2 bg-blue-600 rounded-full"></div>
                  </div>
                  <div className="w-full h-1 bg-slate-100 rounded"></div>
                </div>
              </div>

              {/* Theme Label with Active Indicator */}
              <div className="mt-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <span>System</span>
                </div>
                {theme === 'system' && (
                  <Check className="w-4 h-4 text-blue-500" />
                )}
              </div>
            </div>
          </div>
        </section>
        {/* END: AppearanceCard */}
      </div>
    </AppLayout>
  );
}
