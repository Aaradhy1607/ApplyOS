import type { ApplicationStatus } from "@/types/applyos";

const STATUS_STYLES: Record<ApplicationStatus, { label: string; classes: string }> = {
  saved: {
    label: "Saved",
    classes: "bg-slate-100 text-slate-700 border-slate-200",
  },
  applied: {
    label: "Applied",
    classes: "bg-blue-50 text-blue-700 border-blue-200",
  },
  interviewing: {
    label: "Interviewing",
    classes: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  offer: {
    label: "Offer",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  rejected: {
    label: "Rejected",
    classes: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.saved;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.classes}`}
    >
      {cfg.label}
    </span>
  );
}
