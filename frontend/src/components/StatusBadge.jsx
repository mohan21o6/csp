import React from "react";
import { CheckCircle2, Clock, AlertCircle, RefreshCw, XCircle, Copy } from "lucide-react";

export default function StatusBadge({ status, className = "" }) {
  const normalized = (status || "Submitted").toLowerCase().replace(/\s+/g, "-");

  let badgeClass = "badge-pending";
  let Icon = Clock;

  switch (normalized) {
    case "submitted":
      badgeClass = "badge-submitted";
      Icon = Clock;
      break;
    case "under-review":
    case "verified":
      badgeClass = "badge-verified";
      Icon = AlertCircle;
      break;
    case "assigned":
    case "in-progress":
      badgeClass = "badge-in-progress";
      Icon = RefreshCw;
      break;
    case "resolved":
      badgeClass = "badge-resolved";
      Icon = CheckCircle2;
      break;
    case "rejected":
      badgeClass = "badge-critical";
      Icon = XCircle;
      break;
    case "duplicate":
      badgeClass = "badge-low";
      Icon = Copy;
      break;
    default:
      badgeClass = "badge-pending";
      Icon = Clock;
  }

  return (
    <span className={`badge ${badgeClass} ${className}`}>
      <Icon className="w-3.5 h-3.5" />
      <span>{status || "Submitted"}</span>
    </span>
  );
}
