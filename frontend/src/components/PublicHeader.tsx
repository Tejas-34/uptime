'use client';

import React from 'react';
import Link from 'next/link';

export const PublicHeader: React.FC = () => {
  return (
    <header className="sticky top-0 z-50 w-full backdrop-blur-md bg-[#0b0d13]/85 border-b border-[#1f2637]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo & Brand Identifier */}
        <Link
          aria-label="UptimeWatch Homepage"
          className="flex items-center gap-3 group"
          href="/"
        >
          <div className="h-9 w-9 rounded-lg bg-sky-500 flex items-center justify-center text-white shadow-lg shadow-sky-500/30 transition-transform group-hover:scale-105">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
            >
              <path
                d="M13 10V3L4 14h7v7l9-11h-7z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="flex items-baseline font-bold tracking-tight text-xl text-white">
            <span>Uptime</span>
            <span className="text-sky-400">Watch</span>
          </div>
        </Link>

        {/* Primary Navigation Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
          <a className="hover:text-white transition-colors duration-150" href="#features">
            Features
          </a>
          <a className="hover:text-white transition-colors duration-150" href="#how-it-works">
            How it works
          </a>
          <a className="hover:text-white transition-colors duration-150" href="#security">
            Security
          </a>
        </nav>

        {/* Action Button */}
        <div className="flex items-center gap-4">
          <Link
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 hover:border-slate-600 shadow-sm transition-all duration-150 group"
            href="/login"
          >
            <span>Sign in</span>
            <svg
              className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                d="M9 5l7 7-7 7"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
};

export default PublicHeader;
