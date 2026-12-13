import { STATUS_LABELS } from "../constants.js";

const statusColors = {
  a_prendre_en_charge: "bg-emerald-50 text-emerald-800",
  affectee: "bg-blue-100 text-slate-800",
  en_cours: "bg-amber-100 text-amber-900",
  terminee: "bg-emerald-50 text-emerald-800",
};

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block rounded-md px-3 py-1 text-xs font-semibold ${statusColors[status] || "bg-slate-100 text-slate-800"}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

export default StatusBadge;
