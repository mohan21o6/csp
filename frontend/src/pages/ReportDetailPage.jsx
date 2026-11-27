import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  Clock, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  Image as ImageIcon, 
  Share2, 
  Printer, 
  User, 
  MessageSquare,
  Lock,
  ChevronRight,
  RotateCcw,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import StatusBadge from "../components/StatusBadge";
import PriorityBadge from "../components/PriorityBadge";
import ReportMap from "../components/ReportMap";

export default function ReportDetailPage() {
  const { id } = useParams();
  const { isStaff, user } = useAuth();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);

  // Reopen Modal
  const [reopenModalOpen, setReopenModalOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState("");
  const [reopening, setReopening] = useState(false);
  const [reopenError, setReopenError] = useState("");
  const [reopenSuccess, setReopenSuccess] = useState("");

  const loadReport = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getReport(id);
      setReport(data);
    } catch (err) {
      setError(err.message || "Failed to load report details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [id]);

  const handleReopenSubmit = async (e) => {
    e.preventDefault();
    if (!reopenReason.trim()) {
      setReopenError("Please describe why you are reopening this complaint.");
      return;
    }

    setReopening(true);
    setReopenError("");
    setReopenSuccess("");

    try {
      await api.reopenReport(report.report_id, { reason: reopenReason.trim() });
      setReopenSuccess("Complaint reopened successfully. Municipal officers have been alerted.");
      setTimeout(() => {
        setReopenModalOpen(false);
        setReopenReason("");
        setReopenSuccess("");
        loadReport();
      }, 1500);
    } catch (err) {
      setReopenError(err.message || "Failed to reopen complaint.");
    } finally {
      setReopening(false);
    }
  };

  if (loading) {
    return (
      <div className="container-custom max-w-4xl py-16 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-[#2D6A4F] border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs text-gray-500">Loading civic report details and official timeline...</p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="container-custom max-w-xl py-16 text-center space-y-4">
        <div className="card bg-white p-8 rounded-2xl border border-red-200">
          <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-2" />
          <h2 className="text-lg font-bold text-gray-800">Report Not Found</h2>
          <p className="text-xs text-gray-500 mt-1 mb-4">{error || "Could not find a report matching this ID."}</p>
          <Link to="/track" className="btn-primary text-xs mx-auto">
            &larr; Back to Reports List
          </Link>
        </div>
      </div>
    );
  }

  const evidencePhotos = report.images ? report.images.filter(img => img.image_category !== "resolution_proof") : [];
  const resolutionPhotos = report.images ? report.images.filter(img => img.image_category === "resolution_proof") : [];

  const canReopen = (report.status === "Resolved" || report.status === "Rejected") && 
    (isStaff || (user && report.reporter_id === user.id) || !report.reporter_id);

  return (
    <div className="container-custom py-8 sm:py-12 space-y-8">
      
      {/* Top Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to="/track"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D6A4F] hover:text-[#1B4332]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Reports Tracking</span>
        </Link>

        <div className="flex items-center gap-2">
          {canReopen && (
            <button
              onClick={() => setReopenModalOpen(true)}
              className="btn-secondary text-xs py-1.5 px-3 border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reopen Complaint</span>
            </button>
          )}

          <button
            onClick={() => window.print()}
            className="btn-subtle text-xs py-1.5 px-3"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Receipt</span>
          </button>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              alert("Report link copied to clipboard!");
            }}
            className="btn-subtle text-xs py-1.5 px-3"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>
        </div>
      </div>

      {/* Main Report Header Card */}
      <div className="card bg-white p-6 sm:p-8 rounded-2xl border border-[#E2D9C8] space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-sm bg-[#1B4332] text-white px-3 py-1 rounded-md">
              {report.report_id}
            </span>
            <PriorityBadge priority={report.priority} />
            {report.near_sensitive_location && (
              <span className="text-[11px] font-bold text-red-700 bg-red-100 px-2.5 py-0.5 rounded-full">
                ⚠️ Sensitive Area (School / Hospital)
              </span>
            )}
          </div>
          <StatusBadge status={report.status} />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1B4332] font-['Poppins']">
          {report.issue_category} in {report.locality}
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs text-gray-600 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#2D6A4F] shrink-0" />
            <span>{report.locality}, {report.ward}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#2D6A4F] shrink-0" />
            <span>Reported on {new Date(report.created_at).toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-[#2D6A4F] shrink-0" />
            <span>Reporter: {report.reporter_name || "Anonymous Citizen"}</span>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Description + Location on left, Timeline on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: ISSUE DETAILS & PHOTOS & MINI MAP */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Issue Description Card */}
          <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-3">
            <h3 className="font-bold text-sm text-gray-900 uppercase tracking-wider text-xs">
              Issue Description & Severity
            </h3>
            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
              {report.description}
            </p>

            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-gray-100 text-xs">
              <div>
                <span className="text-gray-500 block text-[11px]">Water Depth:</span>
                <strong className="text-gray-800">{report.estimated_water_depth || "Not specified"}</strong>
              </div>
              <div>
                <span className="text-gray-500 block text-[11px]">Standing Duration:</span>
                <strong className="text-gray-800">{report.standing_duration_days || 1} days</strong>
              </div>
              <div>
                <span className="text-gray-500 block text-[11px]">Population Density:</span>
                <strong className="text-gray-800">{report.population_density || "Residential"}</strong>
              </div>
            </div>
          </div>

          {/* Evidence Photos Gallery */}
          {evidencePhotos.length > 0 && (
            <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-gray-900">
                Citizen Submitted Photo Evidence ({evidencePhotos.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {evidencePhotos.map((photo, i) => (
                  <div
                    key={i}
                    onClick={() => setSelectedImage(api.getImageUrl(photo.file_path))}
                    className="relative h-28 rounded-xl overflow-hidden border border-gray-200 cursor-pointer group hover:opacity-90 transition"
                  >
                    <img src={api.getImageUrl(photo.file_path)} alt="Evidence" className="w-full h-full object-cover group-hover:scale-105 transition duration-200" />
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                      <span className="text-[10px] text-white font-bold bg-black/60 px-2 py-0.5 rounded">Enlarge</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Resolution Proof (If resolved) */}
          {report.status === "Resolved" && (
            <div className="card bg-[#FAF3E0] p-6 rounded-2xl border-2 border-[#2D6A4F] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#2D6A4F]">
                  <CheckCircle2 className="w-5 h-5" />
                  <h3 className="font-bold text-sm uppercase tracking-wider">
                    Official Municipal Resolution Record
                  </h3>
                </div>
                {canReopen && (
                  <button
                    onClick={() => setReopenModalOpen(true)}
                    className="text-xs text-amber-700 hover:text-amber-900 font-bold underline flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Issue Recurred? Reopen</span>
                  </button>
                )}
              </div>
              <p className="text-xs text-gray-800 leading-relaxed">
                {report.resolution_notes || "Stagnant water cleared, drainage channel unclogged, and larvicidal treatment executed."}
              </p>

              {resolutionPhotos.length > 0 && (
                <div className="pt-2">
                  <span className="text-[11px] font-semibold text-[#1B4332] block mb-2">Before & After Field Proof:</span>
                  <div className="grid grid-cols-2 gap-3">
                    {resolutionPhotos.map((photo, i) => (
                      <div
                        key={i}
                        onClick={() => setSelectedImage(api.getImageUrl(photo.file_path))}
                        className="relative h-32 rounded-xl overflow-hidden border-2 border-[#2D6A4F] cursor-pointer"
                      >
                        <img src={api.getImageUrl(photo.file_path)} alt="Resolution proof" className="w-full h-full object-cover" />
                        <span className="absolute bottom-1 right-1 bg-[#2D6A4F] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                          After Cleanup
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mini Leaflet Map */}
          <div className="card bg-white p-4 rounded-2xl border border-[#E2D9C8] space-y-2">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-900">
              Verified Geographic Location
            </h3>
            <ReportMap
              selectedLocation={{ lat: report.latitude, lng: report.longitude }}
              interactivePin={false}
              height="240px"
              center={[report.latitude, report.longitude]}
              zoom={15}
            />
            <div className="flex justify-between text-[11px] font-mono text-gray-500 pt-1">
              <span>Latitude: {report.latitude}</span>
              <span>Longitude: {report.longitude}</span>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: CHRONOLOGICAL REPORT TIMELINE */}
        <div className="lg:col-span-5 space-y-6">
          <div className="card bg-white p-6 sm:p-7 rounded-2xl border border-[#E2D9C8] space-y-6">
            
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-sm text-gray-900 font-['Poppins']">
                Public Action Timeline
              </h3>
              <span className="text-[11px] bg-[#2D6A4F]/10 text-[#2D6A4F] px-2 py-0.5 rounded-full font-semibold">
                {report.timeline_events ? report.timeline_events.length : 0} Events Logged
              </span>
            </div>

            {/* Timeline Stream */}
            <div className="relative pl-6 space-y-6 border-l-2 border-[#2D6A4F]/30 ml-2">
              {report.timeline_events && report.timeline_events.map((event, index) => {
                const isLast = index === report.timeline_events.length - 1;
                return (
                  <div key={event.id || index} className="relative group">
                    
                    {/* Circle Node on Timeline */}
                    <span className={`absolute -left-[31px] top-0 w-4 h-4 rounded-full border-2 border-white shadow-sm flex items-center justify-center ${
                      isLast ? "bg-[#2D6A4F] ring-4 ring-[#2D6A4F]/20" : "bg-[#40916C]"
                    }`}></span>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-gray-900 capitalize">
                          {event.event_type?.replace("_", " ")}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {new Date(event.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit"
                          })}
                        </span>
                      </div>

                      <div className="text-[11px] font-medium text-[#2D6A4F]">
                        {event.actor_name} • <span className="capitalize">{event.actor_role?.replace("_", " ")}</span>
                      </div>

                      <p className="text-xs text-gray-600 bg-gray-50/80 p-2.5 rounded-lg border border-gray-100 leading-relaxed">
                        {event.public_message}
                      </p>

                      {/* Internal Note (Staff only) */}
                      {isStaff && event.internal_note && (
                        <div className="p-2 bg-amber-50/80 border border-amber-200 rounded text-[11px] text-amber-900 flex items-start gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <strong className="block text-[10px] uppercase tracking-wider text-amber-700">Internal Confidential Note</strong>
                            <span>{event.internal_note}</span>
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>

            {/* Officer Quick Actions Shortcut if Staff logged in */}
            {isStaff && (
              <div className="pt-4 border-t border-gray-100">
                <Link
                  to="/dashboard"
                  className="btn-primary w-full text-xs py-2.5 flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Open Admin Console for this Report</span>
                </Link>
              </div>
            )}

          </div>
        </div>

      </div>

      {/* REOPEN COMPLAINT MODAL */}
      {reopenModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#E2D9C8] relative">
            <button
              onClick={() => setReopenModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-amber-700 mb-2">
              <RotateCcw className="w-5 h-5" />
              <h3 className="font-bold text-base font-['Poppins']">Reopen Complaint</h3>
            </div>

            <p className="text-xs text-gray-600 mb-4">
              If stagnant water or mosquito breeding has recurred at this location ({report.locality}), submit details below to re-dispatch the municipal team.
            </p>

            {reopenError && (
              <div className="p-3 mb-3 bg-red-50 text-red-700 text-xs rounded-lg border border-red-200">
                {reopenError}
              </div>
            )}

            {reopenSuccess && (
              <div className="p-3 mb-3 bg-green-50 text-green-800 text-xs rounded-lg border border-green-200 font-semibold">
                {reopenSuccess}
              </div>
            )}

            <form onSubmit={handleReopenSubmit} className="space-y-4">
              <div className="form-group mb-0">
                <label className="form-label text-xs">Reason for Reopening <span className="text-red-500">*</span></label>
                <textarea
                  rows={3}
                  required
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="e.g. Water accumulated again following yesterday's rain; drain culvert remains choked..."
                  className="form-textarea text-xs"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReopenModalOpen(false)}
                  className="btn-subtle text-xs py-2 px-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reopening}
                  className="btn-primary text-xs py-2 px-4 bg-amber-700 hover:bg-amber-800 text-white"
                >
                  {reopening ? "Reopening..." : "Confirm Reopen"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Lightbox Modal */}
      {selectedImage && (
        <div 
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-pointer animate-fade-in"
        >
          <div className="max-w-3xl max-h-[90vh] rounded-2xl overflow-hidden shadow-2xl relative">
            <img src={selectedImage} alt="Enlarged" className="w-full h-full object-contain" />
          </div>
        </div>
      )}

    </div>
  );
}
