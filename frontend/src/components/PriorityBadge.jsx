import React from "react";
import { AlertTriangle, AlertOctagon, Info, ShieldAlert } from "lucide-react";

export default function PriorityBadge({ priority, className = "" }) {
  const p = (priority || "Medium").toLowerCase();

  let badgeClass = "badge-medium";
  let Icon = Info;

  switch (p) {
    case "critical":
      badgeClass = "badge-critical";
      Icon = AlertOctagon;
      break;
    case "high":
      badgeClass = "badge-high";
      Icon = ShieldAlert;
      break;
    case "medium":
      badgeClass = "badge-medium";
      Icon = AlertTriangle;
      break;
    case "low":
    default:
      badgeClass = "badge-low";
      Icon = Info;
      break;
  }

  return (
    <span className={`badge ${badgeClass} ${className}`}>
      <Icon className="w-3 h-3" />
      <span>{priority || "Medium"}</span>
    </span>
  );
}
