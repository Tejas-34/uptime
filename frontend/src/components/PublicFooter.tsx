import React from 'react';
import Link from 'next/link';

export const PublicFooter: React.FC = () => {
  return (
    <footer className="w-full border-t border-slate-800/80 bg-[#0c1017] text-slate-400">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="rounded-2xl border border-slate-800/90 bg-[#0f1420]/80 p-8 sm:p-10 shadow-sm backdrop-blur">
          {/* Main Content Grid */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-8 lg:gap-12">
            {/* Left Brand Column */}
            <div className="md:col-span-2 space-y-3.5">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-blue-500 flex items-center justify-center text-white shadow-sm shadow-blue-500/20">
                  <div className="w-4 h-4 rounded border-2 border-white/90"></div>
                </div>
                <span className="font-bold text-white text-lg tracking-tight">
                  UptimeWatch
                </span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                Production-grade website and API uptime monitoring with instant email alerts.
              </p>
            </div>

            {/* PRODUCT Column */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                PRODUCT
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link href="#features" className="text-slate-300 hover:text-white transition-colors">
                    Features
                  </Link>
                </li>
                <li>
                  <Link href="#how-it-works" className="text-slate-300 hover:text-white transition-colors">
                    How it works
                  </Link>
                </li>
                <li>
                  <Link href="#security" className="text-slate-300 hover:text-white transition-colors">
                    Security
                  </Link>
                </li>
              </ul>
            </div>

            {/* ACCOUNT Column */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                ACCOUNT
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link href="/login" className="text-slate-300 hover:text-white transition-colors">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link href="/login?tab=iam" className="text-slate-300 hover:text-white transition-colors">
                    IAM user sign-in
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="text-slate-300 hover:text-white transition-colors">
                    Dashboard
                  </Link>
                </li>
              </ul>
            </div>

            {/* RESOURCES Column */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                RESOURCES
              </h3>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <a
                    href="http://localhost:8080/swagger-ui.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-white transition-colors"
                  >
                    <span>Swagger API docs</span>
                    <span className="text-xs">↗</span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-white transition-colors"
                  >
                    <span>GitHub</span>
                    <span className="text-xs">↗</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Divider & Credits */}
          <div className="mt-8 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <div>
              &copy; 2026 UptimeWatch. All rights reserved.
            </div>
            <div>
              Built by Isha, Tejas and Kartavya
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default PublicFooter;
