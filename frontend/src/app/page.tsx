"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Chrome,
  Inbox,
  Sparkles,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import { StatusBadge } from "@/components/StatusBadge";
import type { AnalyticsSummary, ApplicationStatus, SyncedJobEmail } from "@/types/applyos";

const PIPELINE_ORDER: { key: ApplicationStatus; label: string; color: string }[] = [
  { key: "saved", label: "Saved", color: "bg-slate-400" },
  { key: "applied", label: "Applied", color: "bg-blue-600" },
  { key: "interviewing", label: "Interviewing", color: "bg-indigo-600" },
  { key: "offer", label: "Offer", color: "bg-emerald-500" },
  { key: "rejected", label: "Rejected", color: "bg-rose-400" },
];

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [syncedEmails, setSyncedEmails] = useState<SyncedJobEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.getAnalytics(),
      api.listSyncedEmails().catch(() => []),
    ])
      .then(([analyticsData, emailsData]) => {
        setAnalytics(analyticsData);
        setSyncedEmails(emailsData);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  const total = analytics?.total_applications || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome to ApplyOS
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage your Profile Vault, tailor resumes with Gemini AI, and track every application.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/studio"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            AI Resume Studio
          </Link>
          <Link
            href="/applications"
            className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Briefcase className="h-4 w-4 text-blue-600" />
            Track Application
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Could not reach the FastAPI backend (`{error}`). Start the backend server on port 8000 to view live data.
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Applications
            </span>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Briefcase className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "—" : total}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {analytics?.by_status?.saved ?? 0} saved ready to apply
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Interviews
            </span>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "—" : analytics?.by_status?.interviewing ?? 0}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {analytics?.by_status?.offer ?? 0} offers received
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Response Rate
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "—" : `${analytics?.response_rate ?? 0}%`}
          </div>
          <p className="mt-1 text-xs text-slate-500">Interview & offer conversion</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Avg ATS Match
            </span>
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {loading
              ? "—"
              : analytics?.avg_match_score != null
                ? `${analytics.avg_match_score}%`
                : "N/A"}
          </div>
          <p className="mt-1 text-xs text-slate-500">Across tailored resumes</p>
        </div>
      </div>

      {/* Pipeline & Quick Setup */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Application Pipeline</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribution across hiring stages
              </p>
            </div>
            <Link
              href="/applications"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-4">
            {PIPELINE_ORDER.map((stage) => {
              const count = analytics?.by_status?.[stage.key] ?? 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={stage.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-700">{stage.label}</span>
                    <span className="text-slate-500">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${stage.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
              <Chrome className="h-3.5 w-3.5" />
              Manifest V3 Auto-Filler
            </div>
            <h2 className="mt-4 text-lg font-bold">Auto-fill any job form in one click</h2>
            <p className="mt-2 text-sm text-blue-100 leading-relaxed">
              Sync your Profile Vault directly with the ApplyOS Chrome Extension to fill Greenhouse,
              Lever, Workday, and custom application forms automatically.
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              href="/profile"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50 transition-colors"
            >
              <UserCheck className="h-4 w-4" />
              Edit Profile Vault
            </Link>
            <Link
              href="/extension"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500/40 border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500/60 transition-colors"
            >
              Extension Setup Guide
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Applications */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Recent Applications</h2>
          <Link
            href="/applications"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            Manage tracker
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3">Company & Role</th>
                <th className="px-6 py-3">Location</th>
                <th className="px-6 py-3">Match Score</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!loading && (!analytics?.recent_applications || analytics.recent_applications.length === 0) && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                    No applications tracked yet. Add your first job in the Job Tracker.
                  </td>
                </tr>
              )}
              {(analytics?.recent_applications || []).map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-900">{app.company}</div>
                    <div className="text-xs text-slate-500">{app.role_title}</div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {app.location || app.work_mode}
                  </td>
                  <td className="px-6 py-4">
                    {app.match_score != null ? (
                      <span className="inline-flex items-center rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                        {app.match_score}% match
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Not tailored</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/studio?appId=${app.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Open Studio
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Synced Gmail Job Feed */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Inbox className="h-4 w-4 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">Gmail Job Inbox Feed</h2>
          </div>
          <Link
            href="/outreach"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            Connect &amp; sync Gmail
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {syncedEmails.length === 0 ? (
            <div className="px-6 py-6 text-sm text-slate-500">
              No Gmail messages synced yet. Visit{" "}
              <Link href="/outreach" className="text-blue-600 font-semibold hover:underline">
                Outreach &amp; Gmail
              </Link>{" "}
              to connect your inbox and sync recruiter &amp; interview updates.
            </div>
          ) : (
            syncedEmails.slice(0, 5).map((mail) => (
              <div key={mail.id} className="px-6 py-3.5 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900">{mail.subject}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{mail.sender}</div>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-1">{mail.snippet}</p>
                </div>
                <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-blue-700">
                  {mail.category.replace("_", " ")}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
