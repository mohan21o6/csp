import React, { useState, useEffect } from "react";
import { 
  Search, 
  Filter, 
  MapPin, 
  RotateCcw, 
  Grid, 
  Map as MapIcon, 
  AlertCircle,
  Calendar,
  Layers,
  Flame
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import api from "../services/api";
import ReportMap from "../components/ReportMap";
import ReportCard from "../components/ReportCard";

const CATEGORIES = [
  "All",
  "Stagnant Water",
  "Waterlogging",
  "Blocked Drain",
  "Mosquito Breeding",
  "Foul Smell",
  "Overflowing Drain",
  "Construction-Site Water",
  "Other Sanitation Issue"
];

const STATUSES = [
  "All",
  "Submitted",
  "Under Review",
  "Verified",
  "Assigned",
  "In Progress",
  "Resolved"
];

const PRIORITIES = ["All", "Critical", "High", "Medium", "Low"];

const WARDS = [
  "All",
  "Ward 1 - Suryaraopet, Vijayawada",
  "Ward 5 - Governorpet, Vijayawada",
  "Ward 10 - Benz Circle, Vijayawada",
  "Ward 20 - Gajuwaka, Visakhapatnam",
  "Ward 25 - Seethammadhara, Visakhapatnam",
  "Ward 30 - Arundalpet, Guntur",
  "Ward 35 - Jagannaickpur, Kakinada",
  "Pedda Amiram Ward - West Godavari"
];

export default function TrackPage() {
  const { t } = useLanguage();

  const [reports, setReports] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [priority, setPriority] = useState("All");
  const [ward, setWard] = useState("All");

  // Mobile View Toggle: "both", "map", "list"
  const [activeTab, setActiveTab] = useState("both");

  // Fetch reports on filter change
  useEffect(() => {
    async function loadReports() {
      setLoading(true);
      setError("");
      try {
        const [res, hts] = await Promise.all([
          api.listReports({
            q: searchTerm.trim() || undefined,
            category: category !== "All" ? category : undefined,
            status: status !== "All" ? status : undefined,
            priority: priority !== "All" ? priority : undefined,
            ward: ward !== "All" ? ward : undefined,
            limit: 100
          }),
          api.getHotspots().catch(() => [])
        ]);
        setReports(res.reports || []);
        setTotal(res.total || 0);
        setHotspots(hts || []);
      } catch (err) {
        setError(err.message || "Failed to load reports from server.");
      } finally {
        setLoading(false);
      }
    }

    const timer = setTimeout(() => {
      loadReports();
    }, 200);

    return () => clearTimeout(timer);
  }, [searchTerm, category, status, priority, ward]);

  const handleResetFilters = () => {
    setSearchTerm("");
    setCategory("All");
    setStatus("All");
    setPriority("All");
    setWard("All");
  };

  return (
    <div className="container-custom py-6 sm:py-10 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2D6A4F] mb-1">
            <MapIcon className="w-4 h-4" />
            <span>Panel 3 • Public Tracking & Map</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#1B4332] font-['Poppins']">
            {t("trackTitle")}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            {t("trackSubtitle")}
          </p>
        </div>

        {/* View Switcher for smaller screens */}
        <div className="flex items-center gap-1.5 p-1 bg-white rounded-lg border border-[#E2D9C8] self-start md:self-auto">
          <button
            onClick={() => setActiveTab("both")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === "both" ? "bg-[#2D6A4F] text-white" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Split View</span>
          </button>
          <button
            onClick={() => setActiveTab("map")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === "map" ? "bg-[#2D6A4F] text-white" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Map Only</span>
          </button>
          <button
            onClick={() => setActiveTab("list")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === "list" ? "bg-[#2D6A4F] text-white" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>List Only</span>
          </button>
        </div>
      </div>

      {/* SEARCH AND FILTER BAR */}
      <div className="card bg-white p-4 sm:p-5 rounded-2xl border border-[#E2D9C8] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          
          {/* Search Input */}
          <div className="lg:col-span-2 relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="form-input text-xs pl-8 py-2"
            />
            <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5" />
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="form-select text-xs py-2"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c === "All" ? t("filterAllCategories") : c}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="form-select text-xs py-2"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s === "All" ? t("filterAllStatuses") : s}</option>
              ))}
            </select>
          </div>

          {/* Ward Filter */}
          <div>
            <select
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              className="form-select text-xs py-2"
            >
              {WARDS.map((w) => (
                <option key={w} value={w}>{w === "All" ? t("filterAllWards") : w}</option>
              ))}
            </select>
          </div>

        </div>

        {/* Filter Summary & Reset */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs text-gray-500">
          <div>
            Showing <strong className="text-[#1B4332]">{reports.length}</strong> of <strong>{total}</strong> civic reports
          </div>
          {(searchTerm || category !== "All" || status !== "All" || ward !== "All" || priority !== "All") && (
            <button
              onClick={handleResetFilters}
              className="text-[#2D6A4F] hover:underline font-semibold flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t("btnResetFilters")}</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200">
          {error}
        </div>
      )}

      {/* TWO-PART SPLIT LAYOUT (MAP + LIST) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* MAP PANEL */}
        {(activeTab === "both" || activeTab === "map") && (
          <div className={`${activeTab === "both" ? "lg:col-span-7" : "lg:col-span-12"} sticky top-24`}>
            <div className="card bg-white p-2.5 rounded-2xl border border-[#E2D9C8]">
              <div className="px-3 py-2 flex items-center justify-between border-b border-gray-100 mb-2">
                <span className="font-bold text-xs text-gray-700 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  <span>Stagnant Water Geolocation Map</span>
                </span>
                <span className="text-[11px] text-gray-400">
                  Click markers to view summary &bull; Toggle hotspots overlay
                </span>
              </div>

              <ReportMap
                reports={reports}
                hotspots={hotspots}
                height={activeTab === "map" ? "680px" : "540px"}
              />
            </div>
          </div>
        )}

        {/* LIST PANEL */}
        {(activeTab === "both" || activeTab === "list") && (
          <div className={`${activeTab === "both" ? "lg:col-span-5" : "lg:col-span-12"} space-y-4`}>
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="card p-6 bg-white animate-pulse space-y-3">
                    <div className="h-40 bg-gray-200 rounded-lg"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            ) : reports.length === 0 ? (
              <div className="card bg-white p-8 text-center rounded-2xl border border-[#E2D9C8]">
                <AlertCircle className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                <h3 className="font-bold text-sm text-gray-800">{t("noReportsFound")}</h3>
                <p className="text-xs text-gray-500 mt-1 mb-4">
                  Try adjusting search keywords or clearing filters.
                </p>
                <button onClick={handleResetFilters} className="btn-secondary text-xs mx-auto">
                  {t("btnResetFilters")}
                </button>
              </div>
            ) : (
              <div className={`space-y-4 ${activeTab === "list" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 space-y-0" : "max-h-[720px] overflow-y-auto pr-1"}`}>
                {reports.map((report) => (
                  <ReportCard key={report.report_id} report={report} />
                ))}
              </div>
            )}
          </div>
        )}

      </div>

    </div>
  );
}
