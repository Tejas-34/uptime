'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ArrowRight, Shield, Zap, Bell, Users, CheckCircle, Activity } from 'lucide-react';

export const HeroCarousel: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const totalSlides = 4;

  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % totalSlides);
    }, 5000);

    return () => clearInterval(timer);
  }, [isPaused]);

  const goToSlide = (index: number) => {
    setCurrentIndex((index + totalSlides) % totalSlides);
  };

  return (
    <div
      className="relative rounded-2xl bg-gradient-to-b from-[#111622] via-[#0d121c] to-[#090d14] border border-[#1f283d] shadow-2xl p-6 sm:p-10 min-h-[380px] flex flex-col justify-between overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Ambient Glow Effect inside Card */}
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[550px] h-[300px] bg-emerald-500/10 blur-[90px] pointer-events-none rounded-full" />

      {/* Carousel Controls: Prev Button */}
      <button
        onClick={() => goToSlide(currentIndex - 1)}
        aria-label="Previous Slide"
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-700/70 flex items-center justify-center text-slate-300 hover:text-white transition shadow-lg"
        type="button"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {/* Carousel Controls: Next Button */}
      <button
        onClick={() => goToSlide(currentIndex + 1)}
        aria-label="Next Slide"
        className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-700/70 flex items-center justify-center text-slate-300 hover:text-white transition shadow-lg"
        type="button"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Slides Wrapper */}
      <div className="relative w-full z-10">
        {/* SLIDE 0: API Health Meter */}
        <div className={`transition-opacity duration-300 ${currentIndex === 0 ? 'block' : 'hidden'}`}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center px-4 md:px-8">
            <div className="md:col-span-7 space-y-5 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-sky-950/60 text-sky-400 border border-sky-800/40">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                Live health meter
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
                See your API health <br className="hidden sm:block" />
                at a glance
              </h1>
              <p className="text-slate-400 text-base sm:text-lg max-w-lg">
                A 0 to 100 score for every monitor, built from uptime consistency and latency percentiles.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-slate-800/90 hover:bg-slate-700 text-white border border-slate-700 transition"
                  href="#cta"
                >
                  Start monitoring free
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  className="inline-flex items-center px-5 py-2.5 rounded-lg text-sm font-medium bg-transparent hover:bg-slate-800/50 text-slate-300 border border-slate-700/60 transition"
                  href="#features"
                >
                  Explore features
                </a>
              </div>
            </div>

            {/* Right Visual: Circular Health Meter SVG Gauge */}
            <div className="md:col-span-5 flex justify-center items-center">
              <div className="relative w-64 h-52 flex flex-col items-center justify-center">
                <svg className="w-56 h-36 overflow-visible" viewBox="0 0 200 120">
                  <defs>
                    <linearGradient id="heroGaugeGradient" x1="0%" x2="100%" y1="0%" y2="0%">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="100%" stopColor="#34d399" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 20 100 A 80 80 0 0 1 180 100"
                    fill="none"
                    stroke="#1f2937"
                    strokeLinecap="round"
                    strokeWidth="14"
                  />
                  <path
                    className="drop-shadow-[0_0_12px_rgba(16,185,129,0.45)]"
                    d="M 20 100 A 80 80 0 0 1 180 100"
                    fill="none"
                    stroke="url(#heroGaugeGradient)"
                    strokeDasharray="251.2"
                    strokeDashoffset="20"
                    strokeLinecap="round"
                    strokeWidth="14"
                  />
                </svg>
                <div className="text-center -mt-16">
                  <div className="text-5xl font-extrabold tracking-tight text-white">94</div>
                  <div className="text-sm font-medium text-emerald-400 mt-1">Healthy</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SLIDE 1: Instant Incident Detection */}
        <div className={`transition-opacity duration-300 ${currentIndex === 1 ? 'block' : 'hidden'}`}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center px-4 md:px-8">
            <div className="md:col-span-7 space-y-5 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                Zero Latency Overhead
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
                Know when APIs fail <br className="hidden sm:block" />
                before users notice
              </h2>
              <p className="text-slate-400 text-base sm:text-lg max-w-lg">
                Multi-region edge probes verify HTTP payload, TLS validity, and response headers every 15 seconds.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-slate-800/90 hover:bg-slate-700 text-white border border-slate-700 transition"
                  href="#cta"
                >
                  Start monitoring free
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Right Visual: Global Probes Diagram */}
            <div className="md:col-span-5 flex justify-center items-center">
              <div className="w-full max-w-xs bg-slate-900/90 p-4 rounded-xl border border-slate-800 shadow-xl space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <span className="text-slate-400 font-sans">Edge Nodes</span>
                  <span className="text-emerald-400 font-sans flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> 5 Active
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>US-East (Virginia)</span>
                  <span className="text-emerald-400">24ms • 200 OK</span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>EU-Central (Frankfurt)</span>
                  <span className="text-emerald-400">38ms • 200 OK</span>
                </div>
                <div className="flex justify-between items-center text-slate-300">
                  <span>AP-South (Mumbai)</span>
                  <span className="text-emerald-400">62ms • 200 OK</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SLIDE 2: Smart Email Alerts */}
        <div className={`transition-opacity duration-300 ${currentIndex === 2 ? 'block' : 'hidden'}`}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center px-4 md:px-8">
            <div className="md:col-span-7 space-y-5 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-950/60 text-indigo-400 border border-indigo-800/40">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                Instant Dispatches
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
                Smart email alerts <br className="hidden sm:block" />
                without notification spam
              </h2>
              <p className="text-slate-400 text-base sm:text-lg max-w-lg">
                Instant alerts when your endpoint degrades or recovers, consolidated to prevent alert fatigue.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-slate-800/90 hover:bg-slate-700 text-white border border-slate-700 transition"
                  href="#cta"
                >
                  Start monitoring free
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Right Visual: Alert Simulation Card */}
            <div className="md:col-span-5 flex justify-center items-center">
              <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded bg-red-950/80 border border-red-800 text-red-400 flex items-center justify-center">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white">Service Degradation Alert</div>
                    <div className="text-[11px] text-slate-400">Delivered via SMTP • 0.3s ago</div>
                  </div>
                </div>
                <p className="text-xs text-slate-300 bg-slate-950/60 p-2.5 rounded border border-slate-800 font-mono">
                  [DOWN] Payments API returned HTTP 504 Gateway Timeout. Automatic re-check scheduled.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* SLIDE 3: Team Access (IAM) */}
        <div className={`transition-opacity duration-300 ${currentIndex === 3 ? 'block' : 'hidden'}`}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center px-4 md:px-8">
            <div className="md:col-span-7 space-y-5 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Granular RBAC
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
                Team access (IAM) <br className="hidden sm:block" />
                with fine permissions
              </h2>
              <p className="text-slate-400 text-base sm:text-lg max-w-lg">
                Add collaborators with specific Read, Create, Update, and Delete roles for each individual monitor group.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-slate-800/90 hover:bg-slate-700 text-white border border-slate-700 transition"
                  href="#cta"
                >
                  Start monitoring free
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Right Visual: IAM Roles Widget */}
            <div className="md:col-span-5 flex justify-center items-center">
              <div className="w-full max-w-xs bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
                <div className="text-xs font-semibold text-slate-300">Project Roles</div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-2 rounded bg-slate-950/70 border border-slate-800 text-xs">
                    <span className="text-slate-200">DevOps Team</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-700 text-emerald-300 text-[10px]">
                      Admin
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2 rounded bg-slate-950/70 border border-slate-800 text-xs">
                    <span className="text-slate-200">External Contractors</span>
                    <span className="px-2 py-0.5 rounded bg-sky-950 border border-sky-700 text-sky-300 text-[10px]">
                      Read Only
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Carousel Pagination Indicator Pills/Dots */}
      <div className="flex justify-center items-center gap-2 mt-8 z-10">
        {[0, 1, 2, 3].map((idx) => (
          <button
            key={idx}
            onClick={() => goToSlide(idx)}
            aria-label={`Slide ${idx + 1}`}
            className={`h-1.5 transition-all duration-300 rounded-full ${
              currentIndex === idx
                ? 'w-6 bg-sky-400'
                : 'w-2 bg-slate-700 hover:bg-slate-500'
            }`}
            type="button"
          />
        ))}
      </div>
    </div>
  );
};

export default HeroCarousel;
