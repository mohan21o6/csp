import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FileText, PlusCircle, AlertCircle, ArrowRight, Clock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import ReportCard from "../components/ReportCard";

export default function MyReportsPage({ onOpenAuthModal }) {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMine() {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const data = await api.getMyReports();
        setReports(data || []);
      } catch (err) {
        console.warn("Error fetching my reports:", err);
      } finally {
        setLoading(false);
      }
    }
    loadMine();
  }, [user]);

  if (!user) {
    return (
      <div className="container-custom max-w-lg py-16 text-center space-y-4">
        <div className="card bg-white p-8 rounded-2xl border border-[#E2D9C8]">
          <FileText className="w-12 h-12 text-[#2D6A4F] mx-auto mb-3 opacity-60" />
          <h2 className="text-xl font-bold text-gray-800">Please Sign In</h2>
          <p className="text-xs text-gray-500 mt-1 mb-6">
            Log in to view all stagnant water reports submitted by your account and receive notifications.
          </p>
          <button onClick={onOpenAuthModal} className="btn-primary text-xs mx-auto">
            Sign In to My Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-custom py-8 sm:py-12 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1B4332] font-['Poppins']">
            My Submitted Civic Reports
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Tracking reports logged under account: <strong>{user.full_name}</strong> ({user.email || user.phone})
          </p>
        </div>

        <Link to="/report" className="btn-primary text-xs py-2.5 px-4 self-start sm:self-auto">
          <PlusCircle className="w-4 h-4" />
          <span>Report New Stagnant Water</span>
        </Link>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-gray-500">
          Loading your reporting history...
        </div>
      ) : reports.length === 0 ? (
        <div className="card bg-white p-12 text-center rounded-2xl border border-[#E2D9C8] space-y-3">
          <FileText className="w-12 h-12 text-gray-400 mx-auto" />
          <h3 className="text-base font-bold text-gray-800">You haven't submitted any reports yet</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            When you notice water accumulation, blocked drains, or mosquito breeding spots, report them here to alert municipal inspectors.
          </p>
          <Link to="/report" className="btn-primary text-xs mx-auto mt-2">
            Submit Your First Report
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reports.map((report) => (
            <ReportCard key={report.report_id} report={report} />
          ))}
        </div>
      )}

    </div>
  );
}
