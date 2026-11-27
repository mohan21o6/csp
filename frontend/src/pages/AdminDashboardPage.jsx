import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  BarChart3, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  AlertOctagon, 
  Download, 
  Search, 
  Filter, 
  RefreshCw, 
  Send, 
  UserPlus, 
  FileCheck, 
  Upload, 
  X, 
  Eye, 
  ShieldAlert, 
  Layers, 
  TrendingUp, 
  Server,
  Flame,
  ArrowUpRight,
  Building,
  RotateCcw,
  Plus
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import StatusBadge from "../components/StatusBadge";
import PriorityBadge from "../components/PriorityBadge";

export default function AdminDashboardPage({ onOpenAuthModal }) {
  const { t } = useLanguage();
  const { user, isStaff, isWardOfficer, isDistrictCollector } = useAuth();

  // Active View Tab
  const [activeTab, setActiveTab] = useState("overview"); // "overview", "reports", "hotspots", "departments", "integrations"
  
  // Stats State
  const [overview, setOverview] = useState({
    total_reports: 0,
    pending_reports: 0,
    in_progress_reports: 0,
    resolved_reports: 0,
    overdue_reports: 0,
    critical_reports: 0,
    wards_monitored: 0
  });
  const [catStats, setCatStats] = useState([]);
  const [wardStats, setWardStats] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [integrations, setIntegrations] = useState([]);

  // Reports Table State
  const [reports, setReports] = useState([]);
  const [tableSearch, setTableSearch] = useState("");
  const [tableStatus, setTableStatus] = useState("All");
  const [tableWard, setTableWard] = useState("All");
  const [tableLoading, setTableLoading] = useState(false);

  // Departments & Officers for Assignment & Management
  const [departments, setDepartments] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [showAddDeptModal, setShowAddDeptModal] = useState(false);
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptMunicipality, setNewDeptMunicipality] = useState("Vijayawada Municipal Corporation");
  const [newDeptDesc, setNewDeptDesc] = useState("");
  const [newDeptEmail, setNewDeptEmail] = useState("");
  const [newDeptPhone, setNewDeptPhone] = useState("");
  const [deptSubmitting, setDeptSubmitting] = useState(false);
  const [deptMessage, setDeptMessage] = useState("");

  // Selected Report for Officer Action Modal
  const [selectedReport, setSelectedReport] = useState(null);
  const [modalMode, setModalMode] = useState(null); // "verify", "assign", "status", "resolve", "escalate", "duplicate", "reopen"
  
  // Action Form Inputs
  const [actionPriority, setActionPriority] = useState("High");
  const [actionDeptId, setActionDeptId] = useState("");
  const [actionOfficerName, setActionOfficerName] = useState("");
  const [actionStatus, setActionStatus] = useState("In Progress");
  const [actionPublicMsg, setActionPublicMsg] = useState("");
  const [actionInternalNote, setActionInternalNote] = useState("");
  const [actionResolutionNotes, setActionResolutionNotes] = useState("");
  const [actionResolutionPhoto, setActionResolutionPhoto] = useState(null);
  const [actionEscalateReason, setActionEscalateReason] = useState("");
  const [actionDuplicateOfId, setActionDuplicateOfId] = useState("");
  const [actionReopenReason, setActionReopenReason] = useState("");
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  // Load Data
  const refreshAllData = async () => {
    setTableLoading(true);
    try {
      const [ov, cat, wrd, hts, itg, depts, offcs, rps] = await Promise.all([
        api.getStatsOverview().catch(() => ({})),
        api.getStatsByCategory().catch(() => []),
        api.getStatsByWard().catch(() => []),
        api.getHotspots().catch(() => []),
        api.listIntegrations().catch(() => []),
        api.listDepartments().catch(() => []),
        api.listOfficers().catch(() => []),
        api.listReports({
          q: tableSearch.trim() || undefined,
          status: tableStatus !== "All" ? tableStatus : undefined,
          ward: isWardOfficer && user?.assigned_ward ? user.assigned_ward : (tableWard !== "All" ? tableWard : undefined),
          limit: 100
        }).catch(() => ({ reports: [] }))
      ]);

      setOverview(ov);
      setCatStats(cat);
      setWardStats(wrd);
      setHotspots(hts);
      setIntegrations(itg);
      setDepartments(depts);
      setOfficers(offcs);
      setReports(rps.reports || []);

      if (depts.length > 0 && !actionDeptId) {
        setActionDeptId(depts[0].id);
      }
    } catch (err) {
      console.warn("Error refreshing dashboard:", err);
    } finally {
      setTableLoading(false);
    }
  };

  useEffect(() => {
    refreshAllData();
  }, [tableSearch, tableStatus, tableWard, user]);

  // Execute Action
  const handleExecuteAction = async (e) => {
    e.preventDefault();
    if (!selectedReport) return;
    setActionSubmitting(true);
    setActionMessage("");

    try {
      if (modalMode === "verify") {
        await api.verifyReport(selectedReport.report_id, {
          priority: actionPriority,
          public_message: actionPublicMsg || "Report location and stagnant water issue verified by ward officer.",
          internal_note: actionInternalNote
        });
      } else if (modalMode === "assign") {
        await api.assignReport(selectedReport.report_id, {
          department_id: Number(actionDeptId),
          officer_name: actionOfficerName || "Sanitation Dispatch Cell",
          public_message: actionPublicMsg || "Dispatched sanitation and drainage team for inspection and corrective action.",
          internal_note: actionInternalNote
        });
      } else if (modalMode === "status") {
        await api.updateStatus(selectedReport.report_id, {
          status: actionStatus,
          public_message: actionPublicMsg || `Status changed to ${actionStatus}`,
          internal_note: actionInternalNote
        });
      } else if (modalMode === "resolve") {
        const formData = new FormData();
        formData.append("resolution_notes", actionResolutionNotes || "Stagnant water cleared and treated.");
        formData.append("public_message", actionPublicMsg || "Issue successfully resolved by municipal field team.");
        if (actionInternalNote) formData.append("internal_note", actionInternalNote);
        if (actionResolutionPhoto) formData.append("proof_photo", actionResolutionPhoto);
        await api.resolveReport(selectedReport.report_id, formData);
      } else if (modalMode === "escalate") {
        await api.escalateReport(selectedReport.report_id, {
          target_authority: isDistrictCollector ? "District Collector" : "Municipal Commissioner",
          reason: actionEscalateReason || "Overdue issue with severe public health vector risk.",
          internal_note: actionInternalNote
        });
      } else if (modalMode === "duplicate") {
        await api.markDuplicate(selectedReport.report_id, {
          parent_report_id: actionDuplicateOfId,
          reason: actionInternalNote || "Merged into existing open civic report."
        });
      } else if (modalMode === "reopen") {
        await api.reopenReport(selectedReport.report_id, {
          reason: actionReopenReason || "Reopened by municipal officer for additional intervention."
        });
      }

      setModalMode(null);
      setSelectedReport(null);
      refreshAllData();
    } catch (err) {
      setActionMessage(err.message || "Action failed.");
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleToggleIntegration = async (id) => {
    try {
      await api.toggleIntegration(id);
      const itg = await api.listIntegrations();
      setIntegrations(itg);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleTestSync = async (id) => {
    try {
      const res = await api.testSyncIntegration(id);
      alert(res.message);
      const itg = await api.listIntegrations();
      setIntegrations(itg);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    setDeptSubmitting(true);
    setDeptMessage("");
    try {
      await api.createDepartment({
        name: newDeptName.trim(),
        municipality: newDeptMunicipality,
        description: newDeptDesc.trim() || undefined,
        contact_email: newDeptEmail.trim() || undefined,
        contact_phone: newDeptPhone.trim() || undefined
      });
      setShowAddDeptModal(false);
      setNewDeptName("");
      setNewDeptDesc("");
      setNewDeptEmail("");
      setNewDeptPhone("");
      const depts = await api.listDepartments();
      setDepartments(depts);
    } catch (err) {
      setDeptMessage(err.message || "Failed to create department.");
    } finally {
      setDeptSubmitting(false);
    }
  };

  const handleToggleDept = async (id) => {
    try {
      await api.toggleDepartment(id);
      const depts = await api.listDepartments();
      setDepartments(depts);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="container-custom py-6 sm:py-10 space-y-8">
      
      {/* Dashboard Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2D6A4F] mb-1">
            <BarChart3 className="w-4 h-4" />
            <span>Panel 4 • Municipal Authority & District Administration</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#1B4332] font-['Poppins']">
            {t("adminDashboardTitle")}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            {user ? (
              <span>Logged in as <strong>{user.full_name}</strong> ({user.role?.replace("_", " ")}) {user.assigned_ward ? `• Assigned to ${user.assigned_ward}` : ""}</span>
            ) : (
              <span>Viewing in Public Inspector Mode. Login for administrative authorization.</span>
            )}
          </p>
        </div>

        {/* Quick actions & CSV export */}
        <div className="flex items-center gap-2.5">
          <a
            href={api.getExportCsvUrl()}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary text-xs py-2 px-3.5 bg-white"
          >
            <Download className="w-4 h-4" />
            <span>{t("btnExportCsv")}</span>
          </a>

          {!user && (
            <button
              onClick={onOpenAuthModal}
              className="btn-primary text-xs py-2 px-4 shadow-sm"
            >
              Sign In as Municipal Officer
            </button>
          )}

          <button
            onClick={refreshAllData}
            className="btn-subtle text-xs py-2 px-3"
            title="Refresh Database Stats"
          >
            <RefreshCw className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      </div>

      {/* OVERVIEW STAT CARDS (Calculated strictly from DB) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        
        {/* Total */}
        <div className="card bg-white p-4 rounded-xl border border-[#E2D9C8]">
          <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
            {t("statTotalReports")}
          </div>
          <div className="text-2xl font-extrabold text-[#1B4332] font-['Poppins'] mt-1">
            {overview.total_reports || 0}
          </div>
          <div className="text-[10px] text-gray-400 mt-1">All historical logs</div>
        </div>

        {/* Pending */}
        <div className="card bg-white p-4 rounded-xl border border-[#E2D9C8]">
          <div className="text-[11px] font-semibold text-[#D97706] uppercase tracking-wider">
            {t("statPendingIssues")}
          </div>
          <div className="text-2xl font-extrabold text-[#D97706] font-['Poppins'] mt-1">
            {overview.pending_reports || 0}
          </div>
          <div className="text-[10px] text-gray-400 mt-1">Needs verification</div>
        </div>

        {/* In Progress */}
        <div className="card bg-white p-4 rounded-xl border border-[#E2D9C8]">
          <div className="text-[11px] font-semibold text-[#4F46E5] uppercase tracking-wider">
            In Progress
          </div>
          <div className="text-2xl font-extrabold text-[#4F46E5] font-['Poppins'] mt-1">
            {overview.in_progress_reports || 0}
          </div>
          <div className="text-[10px] text-gray-400 mt-1">Team dispatched</div>
        </div>

        {/* Resolved */}
        <div className="card bg-white p-4 rounded-xl border border-[#E2D9C8]">
          <div className="text-[11px] font-semibold text-[#2D6A4F] uppercase tracking-wider">
            {t("statResolvedIssues")}
          </div>
          <div className="text-2xl font-extrabold text-[#2D6A4F] font-['Poppins'] mt-1">
            {overview.resolved_reports || 0}
          </div>
          <div className="text-[10px] text-gray-400 mt-1">Action verified</div>
        </div>

        {/* Overdue */}
        <div className="card bg-white p-4 rounded-xl border border-[#E2D9C8]">
          <div className="text-[11px] font-semibold text-red-600 uppercase tracking-wider">
            {t("statOverdue")}
          </div>
          <div className="text-2xl font-extrabold text-red-600 font-['Poppins'] mt-1">
            {overview.overdue_reports || 0}
          </div>
          <div className="text-[10px] text-gray-400 mt-1">Exceeded SLA window</div>
        </div>

        {/* Critical */}
        <div className="card bg-white p-4 rounded-xl border border-[#E2D9C8]">
          <div className="text-[11px] font-semibold text-purple-700 uppercase tracking-wider">
            {t("statCritical")}
          </div>
          <div className="text-2xl font-extrabold text-purple-700 font-['Poppins'] mt-1">
            {overview.critical_reports || 0}
          </div>
          <div className="text-[10px] text-gray-400 mt-1">Vector hotspot risk</div>
        </div>

      </div>

      {/* TABS NAVIGATION */}
      <div className="flex items-center gap-2 border-b border-[#E2D9C8] pb-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "overview"
              ? "bg-white text-[#2D6A4F] border-t-2 border-[#2D6A4F] border-x border-[#E2D9C8]"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>{t("tabOverview")}</span>
        </button>

        <button
          onClick={() => setActiveTab("reports")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "reports"
              ? "bg-white text-[#2D6A4F] border-t-2 border-[#2D6A4F] border-x border-[#E2D9C8]"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>{t("tabReportsList")} ({reports.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("hotspots")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "hotspots"
              ? "bg-white text-[#2D6A4F] border-t-2 border-[#2D6A4F] border-x border-[#E2D9C8]"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Flame className="w-4 h-4 text-orange-500" />
          <span>{t("tabHotspots")}</span>
        </button>

        <button
          onClick={() => setActiveTab("departments")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "departments"
              ? "bg-white text-[#2D6A4F] border-t-2 border-[#2D6A4F] border-x border-[#E2D9C8]"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Departments & Officers ({departments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("integrations")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "integrations"
              ? "bg-white text-[#2D6A4F] border-t-2 border-[#2D6A4F] border-x border-[#E2D9C8]"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Server className="w-4 h-4" />
          <span>{t("tabIntegrations")}</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW & ANALYTICS CHARTS */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Category Breakdown */}
            <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-sm text-gray-900">
                  Reports by Issue Category
                </h3>
                <span className="text-xs text-gray-400">Live Breakdown</span>
              </div>

              <div className="space-y-3">
                {catStats.map((item) => {
                  const pct = overview.total_reports > 0 
                    ? Math.round((item.count / overview.total_reports) * 100) 
                    : 0;
                  return (
                    <div key={item.category}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-gray-700">{item.category}</span>
                        <span className="font-bold text-gray-900">{item.count} ({pct}%)</span>
                      </div>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#2D6A4F] rounded-full"
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Ward-wise Distribution */}
            <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-sm text-gray-900">
                  Ward-wise Problem Distribution
                </h3>
                <span className="text-xs text-gray-400">AP Municipal Jurisdiction</span>
              </div>

              <div className="space-y-3">
                {wardStats.map((w) => {
                  const totalW = w.count || 1;
                  const resPct = Math.round((w.resolved / totalW) * 100);
                  return (
                    <div key={w.ward} className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs">
                      <div className="flex justify-between font-bold text-gray-800 mb-1">
                        <span>{w.ward}</span>
                        <span>{w.count} Reports</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1.5">
                        <span className="text-amber-700 font-semibold">{w.pending} Active / Pending</span>
                        <span className="text-[#2D6A4F] font-semibold">{w.resolved} Cleared ({resPct}%)</span>
                      </div>
                      <div className="w-full h-1.5 bg-amber-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#2D6A4F] rounded-full"
                          style={{ width: `${resPct}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* District Collector Action Highlight */}
          <div className="p-6 bg-gradient-to-r from-[#2D6A4F] to-[#1B4332] text-white rounded-2xl shadow-md border border-[#2D6A4F] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#52B788] uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4" />
                <span>District Rapid Response Directive</span>
              </div>
              <h4 className="text-lg font-bold font-['Poppins']">
                Dengue & Vector Control Cleanliness Drive
              </h4>
              <p className="text-xs text-white/80 max-w-2xl">
                Ward officers are instructed to ensure anti-larvicidal spraying within 24 hours for all construction sites and open basements with standing water.
              </p>
            </div>
            <button
              onClick={() => setActiveTab("reports")}
              className="bg-[#FAF3E0] text-[#1B4332] text-xs font-bold px-4 py-2.5 rounded-lg hover:bg-white transition shrink-0"
            >
              Open Priority Queue &rarr;
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: REPORTS MANAGEMENT TABLE */}
      {activeTab === "reports" && (
        <div className="space-y-4">
          
          {/* Filter Bar */}
          <div className="card bg-white p-4 rounded-xl border border-[#E2D9C8] flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="w-full sm:w-72 relative">
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Search ID, category, locality..."
                className="form-input text-xs pl-8 py-1.5"
              />
              <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-2" />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={tableStatus}
                onChange={(e) => setTableStatus(e.target.value)}
                className="form-select text-xs py-1.5"
              >
                <option value="All">All Statuses</option>
                <option value="Submitted">Submitted</option>
                <option value="Verified">Verified</option>
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>

              <select
                value={tableWard}
                onChange={(e) => setTableWard(e.target.value)}
                className="form-select text-xs py-1.5"
                disabled={isWardOfficer && user?.assigned_ward}
              >
                <option value="All">All Wards</option>
                <option value="Ward 1 - Suryaraopet, Vijayawada">Ward 1 - Suryaraopet, Vijayawada</option>
                <option value="Ward 5 - Governorpet, Vijayawada">Ward 5 - Governorpet, Vijayawada</option>
                <option value="Ward 10 - Benz Circle, Vijayawada">Ward 10 - Benz Circle, Vijayawada</option>
                <option value="Ward 20 - Gajuwaka, Visakhapatnam">Ward 20 - Gajuwaka, Visakhapatnam</option>
                <option value="Ward 25 - Seethammadhara, Visakhapatnam">Ward 25 - Seethammadhara, Visakhapatnam</option>
                <option value="Pedda Amiram Ward - West Godavari">Pedda Amiram Ward - West Godavari</option>
              </select>
            </div>
          </div>

          {/* Table Container */}
          <div className="card bg-white p-0 rounded-2xl border border-[#E2D9C8] overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF3E0] text-gray-700 border-b border-[#E2D9C8] font-bold">
                  <tr>
                    <th className="py-3 px-4">{t("colReportId")}</th>
                    <th className="py-3 px-4">{t("colCategory")}</th>
                    <th className="py-3 px-4">{t("colLocation")}</th>
                    <th className="py-3 px-4">{t("colPriority")}</th>
                    <th className="py-3 px-4">{t("colAssignedTo")}</th>
                    <th className="py-3 px-4">{t("colStatus")}</th>
                    <th className="py-3 px-4">{t("colActions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reports.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-gray-500">
                        No reports matching your search or filter.
                      </td>
                    </tr>
                  ) : (
                    reports.map((r) => (
                      <tr key={r.report_id} className="hover:bg-gray-50/80 transition">
                        
                        {/* ID */}
                        <td className="py-3 px-4 font-mono font-bold text-[#1B4332]">
                          <Link to={`/report/${r.report_id}`} className="hover:underline">
                            {r.report_id}
                          </Link>
                        </td>

                        {/* Category */}
                        <td className="py-3 px-4">
                          <div className="font-semibold text-gray-900">{r.issue_category}</div>
                          {r.near_sensitive_location && (
                            <span className="text-[10px] text-red-600 font-medium">⚠️ Near School/Hospital</span>
                          )}
                        </td>

                        {/* Location */}
                        <td className="py-3 px-4 max-w-[180px]">
                          <div className="font-medium text-gray-800 truncate">{r.locality}</div>
                          <div className="text-[11px] text-gray-500 truncate">{r.ward}</div>
                        </td>

                        {/* Priority */}
                        <td className="py-3 px-4">
                          <PriorityBadge priority={r.priority} />
                        </td>

                        {/* Assigned To */}
                        <td className="py-3 px-4 max-w-[160px]">
                          <div className="text-gray-800 font-medium truncate">
                            {r.assigned_officer_name || "Unassigned"}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4">
                          <StatusBadge status={r.status} />
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <Link
                              to={`/report/${r.report_id}`}
                              className="p-1 text-gray-500 hover:text-[#2D6A4F] rounded hover:bg-gray-100"
                              title="View Full Timeline"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>

                            <button
                              onClick={() => {
                                setSelectedReport(r);
                                setModalMode("verify");
                                setActionPriority(r.priority);
                              }}
                              className="px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200"
                            >
                              Verify
                            </button>

                            <button
                              onClick={() => {
                                setSelectedReport(r);
                                setModalMode("assign");
                              }}
                              className="px-2 py-1 text-[11px] font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded border border-purple-200"
                            >
                              Assign
                            </button>

                            <button
                              onClick={() => {
                                setSelectedReport(r);
                                setModalMode("resolve");
                              }}
                              className="px-2 py-1 text-[11px] font-semibold text-[#1B4332] bg-[#D8F3DC] hover:bg-[#B7E4C7] rounded border border-[#B7E4C7]"
                            >
                              Resolve
                            </button>

                            {r.status === "Resolved" && (
                              <button
                                onClick={() => {
                                  setSelectedReport(r);
                                  setModalMode("reopen");
                                }}
                                className="px-2 py-1 text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 rounded border border-amber-300"
                                title="Reopen Report"
                              >
                                Reopen
                              </button>
                            )}

                            <button
                              onClick={() => {
                                setSelectedReport(r);
                                setModalMode("escalate");
                              }}
                              className="px-2 py-1 text-[11px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded border border-red-200"
                            >
                              Escalate
                            </button>
                          </div>
                        </td>

                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RECURRING PROBLEM HOTSPOTS */}
      {activeTab === "hotspots" && (
        <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" />
                <span>Identified Recurring Stagnant Water Hotspots</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Localities with repeated water accumulation clusters requiring engineering box-culvert desilting.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {hotspots.map((h, i) => (
              <div key={i} className="p-4 bg-orange-50/50 rounded-xl border border-orange-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-gray-900">{h.locality}</span>
                  <span className="font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full text-[10px]">
                    {h.total_incidents} Reports
                  </span>
                </div>
                <div className="text-gray-600">Ward: {h.ward}</div>
                <div className="text-[11px] font-mono text-gray-400">
                  Lat: {h.latitude}, Lng: {h.longitude}
                </div>
                <div className="pt-2 border-t border-orange-200/60 flex items-center justify-between">
                  <span className="font-semibold text-red-600">Risk: {h.risk_level}</span>
                  <Link
                    to={`/track?ward=${encodeURIComponent(h.ward)}`}
                    className="text-[#2D6A4F] font-bold hover:underline flex items-center gap-0.5"
                  >
                    <span>View Cluster</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: DEPARTMENTS & OFFICERS MANAGEMENT */}
      {activeTab === "departments" && (
        <div className="space-y-6">
          
          {/* Departments Header & Add Button */}
          <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
                  <Building className="w-5 h-5 text-[#2D6A4F]" />
                  <span>Municipal Departments & Rapid Response Teams</span>
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Designated municipal wings for de-watering, vector bio-larviciding, and stormwater desilting.
                </p>
              </div>

              {isStaff && (
                <button
                  onClick={() => setShowAddDeptModal(true)}
                  className="btn-primary text-xs py-2 px-3.5 self-start sm:self-auto flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Department</span>
                </button>
              )}
            </div>

            {/* Departments Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {departments.map((dept) => (
                <div
                  key={dept.id}
                  className={`p-4 rounded-xl border text-xs space-y-2 transition ${
                    dept.active ? "bg-white border-gray-200" : "bg-gray-50 border-gray-200 opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-gray-900">{dept.name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      dept.active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"
                    }`}>
                      {dept.active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <p className="text-gray-600 line-clamp-2">{dept.description || "Municipal operational wing"}</p>

                  <div className="pt-2 border-t border-gray-100 flex flex-col gap-1 text-[11px] text-gray-500">
                    <div>🏛️ {dept.municipality}</div>
                    {dept.contact_email && <div>✉️ {dept.contact_email}</div>}
                    {dept.contact_phone && <div>📞 {dept.contact_phone}</div>}
                  </div>

                  {isStaff && (
                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => handleToggleDept(dept.id)}
                        className="btn-subtle text-[11px] py-1 px-2.5"
                      >
                        {dept.active ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Officers Table */}
          <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-4">
            <h3 className="font-bold text-base text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
              <UserPlus className="w-5 h-5 text-[#2D6A4F]" />
              <span>Registered Field Officers & Sanitary Inspectors</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF3E0] text-gray-700 border-b border-[#E2D9C8] font-bold">
                  <tr>
                    <th className="py-2.5 px-3">Officer Name</th>
                    <th className="py-2.5 px-3">Designation / Role</th>
                    <th className="py-2.5 px-3">Assigned Ward</th>
                    <th className="py-2.5 px-3">Contact Email</th>
                    <th className="py-2.5 px-3">Phone</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {officers.map((off) => (
                    <tr key={off.id} className="hover:bg-gray-50">
                      <td className="py-2.5 px-3 font-semibold text-gray-900">{off.full_name}</td>
                      <td className="py-2.5 px-3 capitalize text-gray-700">{off.role?.replace("_", " ")}</td>
                      <td className="py-2.5 px-3 text-[#2D6A4F] font-medium">{off.assigned_ward || "All Jurisdiction"}</td>
                      <td className="py-2.5 px-3 text-gray-600 font-mono text-[11px]">{off.email || "—"}</td>
                      <td className="py-2.5 px-3 text-gray-600 font-mono text-[11px]">{off.phone || "—"}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-800 uppercase">
                          {off.account_status || "Active"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 5: GOV INTEGRATIONS & LOGS */}
      {activeTab === "integrations" && (
        <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-6">
          <div className="border-b border-gray-100 pb-3">
            <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
              <Server className="w-4 h-4 text-[#2D6A4F]" />
              <span>Government Systems & Gateway Integration Configuration</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Configurable adapters for state grievance portals, SMS gateway (CDAC), and District Collector rapid dispatch.
            </p>
          </div>

          <div className="space-y-4">
            {integrations.map((itg) => (
              <div key={itg.id} className="p-4 rounded-xl border border-gray-200 bg-gray-50/50 text-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-gray-800">{itg.provider_name}</h4>
                    <span className="text-[11px] text-gray-500 font-mono">
                      Endpoint: {itg.endpoint_url || "Not configured"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      itg.enabled ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                    }`}>
                      {itg.status_label?.replace("_", " ")}
                    </span>

                    <button
                      onClick={() => handleToggleIntegration(itg.id)}
                      className="btn-subtle text-xs py-1 px-2.5"
                    >
                      {itg.enabled ? "Pause" : "Enable"}
                    </button>

                    <button
                      onClick={() => handleTestSync(itg.id)}
                      className="btn-subtle text-xs py-1 px-2.5"
                    >
                      Test Probe
                    </button>
                  </div>
                </div>

                {/* Delivery Logs */}
                <div className="bg-black/90 text-green-400 p-3 rounded-lg font-mono text-[11px] whitespace-pre-wrap max-h-32 overflow-y-auto">
                  {itg.delivery_logs || "[LOG] Ready for gateway handshake."}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CREATE DEPARTMENT MODAL */}
      {showAddDeptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#E2D9C8] relative">
            <button
              onClick={() => setShowAddDeptModal(false)}
              className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-gray-900 mb-1">Create Municipal Department</h3>
            <p className="text-xs text-gray-500 mb-4">Add a new operational department or rapid response team</p>

            {deptMessage && (
              <div className="p-3 mb-3 bg-red-50 text-red-700 text-xs rounded-lg border border-red-200">
                {deptMessage}
              </div>
            )}

            <form onSubmit={handleCreateDepartment} className="space-y-3.5 text-xs">
              <div className="form-group mb-0">
                <label className="form-label text-xs">Department Name <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="e.g. Desilting & Culvert Maintenance Wing"
                  className="form-input text-xs"
                />
              </div>

              <div className="form-group mb-0">
                <label className="form-label text-xs">Municipality <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={newDeptMunicipality}
                  onChange={(e) => setNewDeptMunicipality(e.target.value)}
                  className="form-input text-xs"
                />
              </div>

              <div className="form-group mb-0">
                <label className="form-label text-xs">Description</label>
                <textarea
                  rows={2}
                  value={newDeptDesc}
                  onChange={(e) => setNewDeptDesc(e.target.value)}
                  placeholder="Operations scope and machinery..."
                  className="form-textarea text-xs"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="form-group mb-0">
                  <label className="form-label text-xs">Contact Email</label>
                  <input
                    type="email"
                    value={newDeptEmail}
                    onChange={(e) => setNewDeptEmail(e.target.value)}
                    placeholder="dept@vmc.ap.gov.in"
                    className="form-input text-xs"
                  />
                </div>
                <div className="form-group mb-0">
                  <label className="form-label text-xs">Contact Phone</label>
                  <input
                    type="text"
                    value={newDeptPhone}
                    onChange={(e) => setNewDeptPhone(e.target.value)}
                    placeholder="+91 866 ..."
                    className="form-input text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddDeptModal(false)}
                  className="btn-subtle text-xs py-2 px-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deptSubmitting}
                  className="btn-primary text-xs py-2 px-4"
                >
                  {deptSubmitting ? "Creating..." : "Save Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OFFICER ACTION MODAL */}
      {modalMode && selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#E2D9C8] relative max-h-[90vh] overflow-y-auto">
            
            <button
              onClick={() => setModalMode(null)}
              className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2D6A4F] bg-[#2D6A4F]/10 px-2.5 py-0.5 rounded">
                Report {selectedReport.report_id}
              </span>
              <h3 className="text-lg font-bold text-gray-900 mt-1 capitalize">
                Administrative Action: {modalMode}
              </h3>
              <p className="text-xs text-gray-500">{selectedReport.issue_category} in {selectedReport.ward}</p>
            </div>

            {actionMessage && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 text-xs rounded-lg border border-red-200">
                {actionMessage}
              </div>
            )}

            <form onSubmit={handleExecuteAction} className="space-y-4 text-xs">
              
              {/* VERIFY MODE */}
              {modalMode === "verify" && (
                <>
                  <div className="form-group mb-0">
                    <label className="form-label text-xs">Confirm / Adjust Priority</label>
                    <select
                      value={actionPriority}
                      onChange={(e) => setActionPriority(e.target.value)}
                      className="form-select text-xs"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>

                  <div className="form-group mb-0">
                    <label className="form-label text-xs">Public Inspection Update</label>
                    <input
                      type="text"
                      value={actionPublicMsg}
                      onChange={(e) => setActionPublicMsg(e.target.value)}
                      placeholder="On-site inspection completed. Vector risk confirmed."
                      className="form-input text-xs"
                    />
                  </div>
                </>
              )}

              {/* ASSIGN MODE */}
              {modalMode === "assign" && (
                <>
                  <div className="form-group mb-0">
                    <label className="form-label text-xs">Target Municipal Department</label>
                    <select
                      value={actionDeptId}
                      onChange={(e) => setActionDeptId(e.target.value)}
                      className="form-select text-xs"
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group mb-0">
                    <label className="form-label text-xs">Assigned Field Team / Inspector</label>
                    <input
                      type="text"
                      value={actionOfficerName}
                      onChange={(e) => setActionOfficerName(e.target.value)}
                      placeholder="e.g. K. Suresh Kumar (Ward 12 Lead)"
                      className="form-input text-xs"
                    />
                  </div>
                </>
              )}

              {/* RESOLVE MODE */}
              {modalMode === "resolve" && (
                <>
                  <div className="form-group mb-0">
                    <label className="form-label text-xs">Corrective Resolution Notes <span className="text-red-500">*</span></label>
                    <textarea
                      rows={3}
                      required
                      value={actionResolutionNotes}
                      onChange={(e) => setActionResolutionNotes(e.target.value)}
                      placeholder="e.g. De-watering pumps drained 10,000L. Open drain unclogged, culvert desilted, and chemical larvicide applied."
                      className="form-textarea text-xs"
                    ></textarea>
                  </div>

                  <div className="form-group mb-0">
                    <label className="form-label text-xs">Upload Resolution Proof Photo</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setActionResolutionPhoto(e.target.files[0])}
                      className="form-input text-xs"
                    />
                  </div>
                </>
              )}

              {/* REOPEN MODE */}
              {modalMode === "reopen" && (
                <div className="form-group mb-0">
                  <label className="form-label text-xs">Reason for Reopening Report <span className="text-red-500">*</span></label>
                  <textarea
                    rows={3}
                    required
                    value={actionReopenReason}
                    onChange={(e) => setActionReopenReason(e.target.value)}
                    placeholder="e.g. Water accumulation recurred following heavy rainfall. Additional desilting required."
                    className="form-textarea text-xs"
                  ></textarea>
                </div>
              )}

              {/* ESCALATE MODE */}
              {modalMode === "escalate" && (
                <div className="form-group mb-0">
                  <label className="form-label text-xs">Reason for Escalation to Commissioner / Collector <span className="text-red-500">*</span></label>
                  <textarea
                    rows={3}
                    required
                    value={actionEscalateReason}
                    onChange={(e) => setActionEscalateReason(e.target.value)}
                    placeholder="e.g. Persistent basement excavation water accumulation with severe mosquito breeding near public primary school."
                    className="form-textarea text-xs"
                  ></textarea>
                </div>
              )}

              {/* Internal Staff Note (Always available) */}
              <div className="form-group mb-0">
                <label className="form-label text-xs">
                  <span>Internal Staff Confidential Note</span>
                  <span className="text-[10px] text-gray-400 font-normal">(Hidden from public view)</span>
                </label>
                <input
                  type="text"
                  value={actionInternalNote}
                  onChange={(e) => setActionInternalNote(e.target.value)}
                  placeholder="Internal comments for ward supervisory team..."
                  className="form-input text-xs"
                />
              </div>

              {/* Submit Action */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="btn-subtle text-xs py-2 px-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionSubmitting}
                  className="btn-primary text-xs py-2 px-4"
                >
                  {actionSubmitting ? "Executing..." : "Confirm & Save Action"}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
