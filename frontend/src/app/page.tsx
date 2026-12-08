'use client';

import React from 'react';
import Link from 'next/link';
import PublicHeader from '@/components/PublicHeader';
import PublicFooter from '@/components/PublicFooter';
import HeroCarousel from '@/components/HeroCarousel';
import { useAuth } from '@/lib/auth-context';
import {
  Clock,
  Bell,
  Shield,
  Activity,
  Users,
  FileText,
  Key,
  Lock,
  CheckCircle,
} from 'lucide-react';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#0b0d13] text-slate-200 antialiased selection:bg-sky-500 selection:text-white flex flex-col justify-between">
      {/* Header */}
      <PublicHeader />

      {/* Main Content */}
      <main className="flex-grow">
        {/* Hero Carousel Section */}
        <section aria-label="Hero Showcase" className="relative pt-8 pb-12 overflow-hidden">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <HeroCarousel />
          </div>
        </section>

        {/* Live Status Card Preview Section */}
        <section aria-label="Live Status Card Preview" className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <div className="rounded-xl bg-[#111622]/90 border border-[#1f283d] p-6 shadow-xl backdrop-blur-sm">
            {/* Header Info Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
              <div className="flex items-start sm:items-center gap-3">
                <div className="mt-0.5 sm:mt-0 p-2 rounded-lg bg-emerald-950/50 border border-emerald-800/60 text-emerald-400">
                  <CheckCircle className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-base font-semibold text-white tracking-wide">
                      Production Checkout Gateway API
                    </h3>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-950/80 text-emerald-400 border border-emerald-800/40">
                      Operational
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">
                    https://api.payments.example/v2/healthz
                  </p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-xs text-slate-400 block font-medium">Uptime (24h)</span>
                <span className="text-xl font-bold text-emerald-400 tracking-tight">99.99%</span>
              </div>
            </div>

            {/* 30-Day / Recent Timeline Pills */}
            <div className="mt-6 mb-6">
              <div className="flex justify-between items-center text-xs text-slate-400 mb-2 font-mono">
                <span>Past 30 hours checks</span>
                <span className="text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  All systems normal
                </span>
              </div>
              {/* 30 Micro Status Bars Container */}
              <div className="flex items-center gap-1 sm:gap-1.5 w-full py-1">
                {Array.from({ length: 30 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex-grow h-8 rounded-sm bg-emerald-500/90 hover:bg-emerald-400 cursor-pointer transition-all hover:-translate-y-1"
                    title={`Check #${i + 1}: 200 OK (${55 + (i % 15)}ms)`}
                  />
                ))}
              </div>
            </div>

            {/* Metrics Footer Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-800/80 font-mono">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-slate-400 block font-sans">
                  Avg response
                </span>
                <span className="text-base sm:text-lg font-bold text-white">68 ms</span>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-slate-400 block font-sans">
                  Check every
                </span>
                <span className="text-base sm:text-lg font-bold text-sky-400">30s</span>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-slate-400 block font-sans">
                  Checks (30d)
                </span>
                <span className="text-base sm:text-lg font-bold text-white">86,400</span>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-slate-400 block font-sans">
                  Incidents
                </span>
                <span className="text-base sm:text-lg font-bold text-emerald-400">0</span>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section aria-label="Features" className="max-w-6xl mx-auto px-4 sm:px-6 py-20" id="features">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-950/70 text-sky-400 border border-sky-800/50 mb-4">
              Engineered for high reliability
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-3">
              Everything you need to monitor critical services
            </h2>
            <p className="text-slate-400 text-base">
              Non-blocking HTTP checkers, instant alerts, and built-in SSRF protection.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <div className="rounded-xl bg-[#121620] border border-[#1f2637] p-6 hover:border-sky-500/40 hover:bg-[#151a26] transition duration-200 group flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-sky-950/70 border border-sky-800/50 text-sky-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                  <Clock className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2 group-hover:text-sky-300 transition-colors">
                  Automated periodic checks
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Intervals down to 15 seconds. Verifies the expected HTTP status and measures latency.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="rounded-xl bg-[#121620] border border-[#1f2637] p-6 hover:border-emerald-500/40 hover:bg-[#151a26] transition duration-200 group flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-emerald-950/70 border border-emerald-800/50 text-emerald-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                  <Bell className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2 group-hover:text-emerald-300 transition-colors">
                  Smart email alerts
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Instant emails when a service goes DOWN or recovers, without duplicate spam.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="rounded-xl bg-[#121620] border border-[#1f2637] p-6 hover:border-purple-500/40 hover:bg-[#151a26] transition duration-200 group flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-purple-950/70 border border-purple-800/50 text-purple-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                  <Shield className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2 group-hover:text-purple-300 transition-colors">
                  SSRF defense
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Blocks private networks, localhost, and cloud metadata addresses before any request.
                </p>
              </div>
            </div>

            {/* Feature 4 */}
            <div className="rounded-xl bg-[#121620] border border-[#1f2637] p-6 hover:border-sky-500/40 hover:bg-[#151a26] transition duration-200 group flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-sky-950/70 border border-sky-800/50 text-sky-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                  <Activity className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2 group-hover:text-sky-300 transition-colors">
                  Live health meter
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  A 0 to 100 score for each monitor, updated in real time.
                </p>
              </div>
            </div>

            {/* Feature 5 */}
            <div className="rounded-xl bg-[#121620] border border-[#1f2637] p-6 hover:border-emerald-500/40 hover:bg-[#151a26] transition duration-200 group flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-emerald-950/70 border border-emerald-800/50 text-emerald-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2 group-hover:text-emerald-300 transition-colors">
                  Team access (IAM)
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Add users with Read, Create, Update, and Delete permissions per project.
                </p>
              </div>
            </div>

            {/* Feature 6 */}
            <div className="rounded-xl bg-[#121620] border border-[#1f2637] p-6 hover:border-purple-500/40 hover:bg-[#151a26] transition duration-200 group flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-purple-950/70 border border-purple-800/50 text-purple-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2 group-hover:text-purple-300 transition-colors">
                  Execution history
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Every check logged with status, latency, and response details.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section aria-label="How it works" className="max-w-6xl mx-auto px-4 sm:px-6 py-16" id="how-it-works">
          <div className="text-center max-w-xl mx-auto mb-12">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-950/60 text-sky-400 border border-sky-800/40 mb-4">
              How it works
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Up and running in three steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl bg-[#111622] border border-[#1f283d] p-6 relative hover:border-slate-600 transition">
              <div className="w-9 h-9 rounded-lg bg-sky-500 text-white font-bold flex items-center justify-center text-sm mb-4 shadow-md shadow-sky-500/20">
                1
              </div>
              <h3 className="text-base font-semibold text-white mb-2">Add a monitor</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Enter a URL, method, interval, and the status code you expect.
              </p>
            </div>

            <div className="rounded-xl bg-[#111622] border border-[#1f283d] p-6 relative hover:border-slate-600 transition">
              <div className="w-9 h-9 rounded-lg bg-sky-500 text-white font-bold flex items-center justify-center text-sm mb-4 shadow-md shadow-sky-500/20">
                2
              </div>
              <h3 className="text-base font-semibold text-white mb-2">We check it</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                A background worker runs your checks on schedule with strict timeouts.
              </p>
            </div>

            <div className="rounded-xl bg-[#111622] border border-[#1f283d] p-6 relative hover:border-slate-600 transition">
              <div className="w-9 h-9 rounded-lg bg-sky-500 text-white font-bold flex items-center justify-center text-sm mb-4 shadow-md shadow-sky-500/20">
                3
              </div>
              <h3 className="text-base font-semibold text-white mb-2">Get alerted</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                You get an email the moment it goes down or comes back up.
              </p>
            </div>
          </div>
        </section>

        {/* Security Section */}
        <section aria-label="Security Architecture" className="max-w-6xl mx-auto px-4 sm:px-6 py-16" id="security">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-950/60 text-sky-400 border border-sky-800/40 mb-4">
              Security
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-3">
              Built to be safe by default
            </h2>
            <p className="text-slate-400 text-base">
              Your monitors can only reach the public internet, and only you decide who sees them.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-xl bg-[#111622] border border-[#1f283d] p-5 flex items-start gap-4">
              <div className="p-2.5 rounded-lg bg-sky-950/50 border border-sky-800/50 text-sky-400 shrink-0">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white mb-1">Google sign-in</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  No passwords are stored for the root user.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#111622] border border-[#1f283d] p-5 flex items-start gap-4">
              <div className="p-2.5 rounded-lg bg-emerald-950/50 border border-emerald-800/50 text-emerald-400 shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white mb-1">Secure sessions</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Server-side sessions with HttpOnly, SameSite cookies.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#111622] border border-[#1f283d] p-5 flex items-start gap-4">
              <div className="p-2.5 rounded-lg bg-purple-950/50 border border-purple-800/50 text-purple-400 shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white mb-1">SSRF protection</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Private, localhost, and metadata addresses are blocked.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#111622] border border-[#1f283d] p-5 flex items-start gap-4">
              <div className="p-2.5 rounded-lg bg-sky-950/50 border border-sky-800/50 text-sky-400 shrink-0">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white mb-1">Ownership checks</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Every request is verified against the signed-in user and their permissions.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Call to Action Section */}
        <section aria-label="Get Started Call to Action" className="max-w-6xl mx-auto px-4 sm:px-6 py-16" id="cta">
          <div className="relative rounded-2xl bg-gradient-to-b from-[#0a1a36] via-[#091428] to-[#070e1d] border border-sky-900/60 p-8 sm:p-14 text-center overflow-hidden shadow-2xl">
            {/* Heartbeat Line Graphic */}
            <div className="flex justify-center mb-6">
              <svg className="w-36 h-10 text-sky-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 160 40">
                <path d="M 0 20 L 45 20 L 55 5 L 65 35 L 75 10 L 85 28 L 92 20 L 160 20" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-3">
              Start monitoring in a minute
            </h2>
            <p className="text-slate-300 text-sm sm:text-base max-w-lg mx-auto mb-8">
              Sign in with Google, add your first URL, and get an email when it goes down.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/login?tab=root"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg text-sm font-semibold bg-white hover:bg-slate-100 text-slate-900 shadow-lg shadow-white/10 transition"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                </svg>
                Sign in with Google
              </Link>

              <Link
                href="/login?tab=iam"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition"
              >
                IAM user sign-in
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <PublicFooter />
    </div>
  );
}
