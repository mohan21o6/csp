import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Calendar, Clock, ArrowRight, Image as ImageIcon } from "lucide-react";
import StatusBadge from "./StatusBadge";
import PriorityBadge from "./PriorityBadge";
import api from "../services/api";

export default function ReportCard({ report }) {
  const thumbnail = report.images && report.images.length > 0 
    ? api.getImageUrl(report.images[0].file_path)
    : null;

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="card hover:border-[#2D6A4F] transition-all duration-200 flex flex-col justify-between group">
      <div>
        {/* Thumbnail or placeholder */}
        <div className="relative h-44 w-full rounded-lg overflow-hidden bg-gray-100 mb-4 border border-[#E2D9C8]">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={report.issue_category}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                e.target.style.display = "none";
                e.target.nextSibling.style.display = "flex";
              }}
            />
          ) : null}
          <div 
            className="w-full h-full flex flex-col items-center justify-center bg-[#FAF3E0] text-[#2D6A4F] p-4 text-center"
            style={{ display: thumbnail ? "none" : "flex" }}
          >
            <div className="w-12 h-12 rounded-full bg-[#2D6A4F]/10 flex items-center justify-center mb-2">
              <ImageIcon className="w-6 h-6 text-[#2D6A4F]" />
            </div>
            <span className="text-xs font-semibold">{report.issue_category}</span>
          </div>

          {/* Badges on top of image */}
          <div className="absolute top-2.5 left-2.5">
            <span className="text-[11px] font-bold bg-[#1B4332]/90 text-white backdrop-blur-sm px-2.5 py-1 rounded-md shadow-sm">
              {report.report_id}
            </span>
          </div>

          <div className="absolute top-2.5 right-2.5">
            <PriorityBadge priority={report.priority} />
          </div>
        </div>

        {/* Content */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-base text-gray-900 line-clamp-1 group-hover:text-[#2D6A4F] transition-colors">
              {report.issue_category}
            </h3>
            <StatusBadge status={report.status} />
          </div>

          <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
            {report.description}
          </p>

          <div className="pt-2 flex flex-col gap-1.5 text-xs text-gray-500 border-t border-gray-100">
            <div className="flex items-center gap-1.5 text-gray-700 font-medium line-clamp-1">
              <MapPin className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" />
              <span>{report.locality}, {report.ward}</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-gray-400">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {formatDate(report.created_at)}
              </span>
              {report.assigned_officer_name && (
                <span className="text-[#2D6A4F] font-medium truncate max-w-[140px]">
                  👤 {report.assigned_officer_name}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Action */}
      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
        <span className="text-[11px] text-gray-400 font-mono">
          {report.municipality ? report.municipality.split(" ")[0] : "Municipal"}
        </span>
        <Link
          to={`/report/${report.report_id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6A4F] hover:text-[#1B4332] group-hover:translate-x-0.5 transition-transform"
        >
          <span>View Details & Timeline</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
