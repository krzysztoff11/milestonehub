import Link from "next/link";
import {
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  ArrowRight,
  GitPullRequest,
  History,
} from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#0a0d12] text-slate-100">
      <div className="mx-auto max-w-4xl px-6 py-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <ClipboardCheck className="h-3.5 w-3.5" /> MilestoneHub by KrisFal Tools
        </div>

        <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Embedded{" "}
          <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            client portals &amp; deliverable approvals
          </span>{" "}
          inside your hub.
        </h1>

        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-400">
          Built for agencies, productized services, and coaching retainers.
          Replace scattered email threads and messy Notion links with structured
          milestones, revision caps, and 1-click timestamped client sign-offs.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:opacity-95"
          >
            Open Interactive Demo <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/experiences/demo_agency_portal"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-200 hover:border-slate-700"
          >
            Preview Client Portal
          </Link>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <h2 className="mt-3 text-sm font-semibold text-white">
              1-Click Deliverable Sign-Off
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Clients review Figma, Loom, or staging links and approve
              deliverables with an immutable timestamped record.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <GitPullRequest className="h-5 w-5 text-cyan-400" />
            <h2 className="mt-3 text-sm font-semibold text-white">
              Built-In Revision Caps
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Track revision rounds per milestone automatically so scope creep
              never eats your retainer margins.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <History className="h-5 w-5 text-amber-400" />
            <h2 className="mt-3 text-sm font-semibold text-white">
              Zero-PII Audit Log
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Every status change and sign-off is logged against anonymous
              platform user IDs — exportable JSON with zero personal data.
            </p>
          </div>
        </div>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-6 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-500" /> Privacy-first · Zero PII stored
          </span>
          <span>Works with Whop · Built by KrisFal Tools</span>
        </footer>
      </div>
    </main>
  );
}
