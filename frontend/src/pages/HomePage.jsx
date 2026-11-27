import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  AlertTriangle, 
  MapPin, 
  ShieldCheck, 
  Users, 
  ArrowRight, 
  CheckCircle, 
  Clock, 
  Droplets, 
  Activity, 
  ChevronDown, 
  ChevronUp, 
  Sparkles,
  PhoneCall
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import api from "../services/api";
import ReportCard from "../components/ReportCard";

export default function HomePage() {
  const { t } = useLanguage();
  const [stats, setStats] = useState({
    total_reports: 8,
    pending_reports: 3,
    in_progress_reports: 3,
    resolved_reports: 2,
    wards_monitored: 6
  });
  const [recentReports, setRecentReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(null);

  useEffect(() => {
    async function loadHomeData() {
      try {
        const [statsData, reportsData] = await Promise.all([
          api.getStatsOverview().catch(() => null),
          api.listReports({ limit: 4 }).catch(() => null)
        ]);

        if (statsData) setStats(statsData);
        if (reportsData && reportsData.reports) setRecentReports(reportsData.reports);
      } catch (err) {
        console.warn("Could not load home data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadHomeData();
  }, []);

  const faqs = [
    { q: t("faq1Q"), a: t("faq1A") },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
    {
      q: "What types of stagnant water problems can be reported?",
      a: "Citizens can report road waterlogging, blocked roadside drains, open manholes overflowing with sludge, water accumulation in construction basements, and visible mosquito larva hotspots."
    },
    {
      q: "How can Ward Officers verify reports?",
      a: "Ward officers receive geo-tagged notifications, inspect the site, update status to Verified, and dispatch municipal suction de-watering or bio-larviciding sanitation crews."
    }
  ];

  return (
    <div className="space-y-16 lg:space-y-24 pb-16">
      
      {/* HERO SECTION */}
      <section className="pt-4 sm:pt-8 pb-4 sm:pb-8">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Hero Content */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Civic badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#2D6A4F]/10 border border-[#2D6A4F]/25 text-[#2D6A4F] text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
                <span>{t("heroLiveStatus")}</span>
              </div>

              {/* Headline */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-5xl xl:text-6xl font-extrabold text-[#1B4332] tracking-tight leading-[1.15] font-['Poppins']">
                {t("heroTitleLine1")}<br />
                <span className="text-[#2D6A4F]">{t("heroTitleLine2")}</span>
              </h1>

              {/* Subtitle */}
              <p className="text-base sm:text-lg text-gray-700 leading-relaxed max-w-2xl">
                {t("heroSubtitle")}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/report"
                  className="btn-primary text-base sm:text-lg font-bold px-7 py-3.5 shadow-xl shadow-[#2D6A4F]/30 hover:shadow-2xl transition-all"
                >
                  <AlertTriangle className="w-5 h-5" />
                  <span>{t("btnReportIssue")}</span>
                </Link>

                <Link
                  to="/track"
                  className="btn-secondary text-base sm:text-lg font-semibold px-6 py-3.5 bg-white hover:bg-white/90 shadow-md"
                >
                  <MapPin className="w-5 h-5 text-[#2D6A4F]" />
                  <span>{t("btnViewReports")}</span>
                </Link>
              </div>

              {/* Mosquito Prevention Strip */}
              <div className="flex items-center gap-3 p-3.5 bg-white/80 rounded-xl border border-[#E2D9C8] text-xs text-gray-700 max-w-xl shadow-sm">
                <span className="text-xl">🦟</span>
                <div>
                  <strong className="text-[#1B4332]">{t("heroBadgeMosquito")}</strong>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Early reporting reduces disease vector breeding within 48 to 72 hours.
                  </p>
                </div>
              </div>

            </div>

            {/* Right Hero Visual Card */}
            <div className="lg:col-span-5 relative w-full">
              <div className="relative rounded-3xl overflow-hidden border-2 border-[#E2D9C8] shadow-2xl bg-white p-2.5">
                
                {/* Visual Image container */}
                <div className="relative h-72 sm:h-88 lg:h-[420px] xl:h-[460px] w-full rounded-2xl overflow-hidden bg-gray-100 group">
                  <img
                    src="/images/stagnant_water_hero.jpg"
                    alt="Municipal inspection of stagnant water and drainage blockage"
                    className="w-full h-full object-cover rounded-2xl transform group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      e.target.style.display = "none";
                      e.target.nextSibling.style.display = "flex";
                    }}
                  />

                  {/* Fallback SVG container if image fails to load */}
                  <div className="absolute inset-0 bg-gradient-to-br from-[#2D6A4F] to-[#1B4332] text-white p-6 flex-col justify-between hidden">
                    <div className="flex items-center justify-between">
                      <span className="bg-[#FAF3E0] text-[#1B4332] font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider">
                        Civic Vector Control
                      </span>
                      <span className="text-xs bg-white/20 px-2.5 py-1 rounded-full font-medium">
                        Ward Active
                      </span>
                    </div>
                    <div className="my-auto text-center space-y-2">
                      <Droplets className="w-12 h-12 text-[#52B788] mx-auto" />
                      <h3 className="text-lg font-bold">Stagnant Water Clearance</h3>
                      <p className="text-xs text-white/80">Connecting citizens and sanitation teams for clean roads.</p>
                    </div>
                  </div>

                  {/* Top Overlay Badges */}
                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between z-10 pointer-events-none">
                    <span className="bg-[#1B4332]/90 backdrop-blur-md text-white font-bold text-[11px] px-3 py-1.5 rounded-full uppercase tracking-wider shadow-md border border-white/20">
                      Civic Vector Inspection
                    </span>
                    <span className="text-xs bg-white/95 backdrop-blur-md text-[#2D6A4F] px-2.5 py-1 rounded-full font-bold shadow-md border border-[#E2D9C8]">
                      Active Response
                    </span>
                  </div>

                  {/* Bottom Stats Floating Bubble */}
                  <div className="absolute bottom-3 left-3 right-3 z-10 bg-white/95 backdrop-blur-md text-[#1F2937] p-3 rounded-xl shadow-lg border border-[#E2D9C8] flex items-center justify-around">
                    <div className="text-center">
                      <div className="text-lg font-extrabold text-[#2D6A4F] font-['Poppins']">{stats.resolved_reports}</div>
                      <div className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Resolved</div>
                    </div>
                    <div className="h-7 w-px bg-gray-200"></div>
                    <div className="text-center">
                      <div className="text-lg font-extrabold text-[#D97706] font-['Poppins']">{stats.pending_reports}</div>
                      <div className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">In Progress</div>
                    </div>
                    <div className="h-7 w-px bg-gray-200"></div>
                    <div className="text-center">
                      <div className="text-lg font-extrabold text-[#1B4332] font-['Poppins']">{stats.wards_monitored}</div>
                      <div className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Wards</div>
                    </div>
                  </div>

                </div>

              </div>

              {/* Floating leaf motif badge */}
              <div className="absolute -bottom-4 -left-3 bg-[#FAF3E0] border-2 border-[#2D6A4F] text-[#2D6A4F] px-3.5 py-2 rounded-xl shadow-lg flex items-center gap-2 font-bold text-xs z-20">
                <span className="text-base">🌿</span>
                <span>Clean Communities • Healthy Tomorrow</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 4 FEATURE HIGHLIGHTS */}
      <section className="bg-white py-14 border-y border-[#E2D9C8]">
        <div className="container-custom">
          
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold text-[#1B4332] font-['Poppins']">
              Why StagniSafe?
            </h2>
            <p className="text-sm text-gray-600 mt-2">
              Empowering local citizens and connecting municipal teams for swift standing water elimination.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Feat 1 */}
            <div className="card-cream p-6 rounded-2xl hover:border-[#2D6A4F] transition group">
              <div className="w-12 h-12 rounded-xl bg-[#2D6A4F] text-white flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <AlertTriangle className="w-6 h-6 text-[#52B788]" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {t("feat1Title")}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                {t("feat1Desc")}
              </p>
            </div>

            {/* Feat 2 */}
            <div className="card-cream p-6 rounded-2xl hover:border-[#2D6A4F] transition group">
              <div className="w-12 h-12 rounded-xl bg-[#2D6A4F] text-white flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <MapPin className="w-6 h-6 text-[#52B788]" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {t("feat2Title")}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                {t("feat2Desc")}
              </p>
            </div>

            {/* Feat 3 */}
            <div className="card-cream p-6 rounded-2xl hover:border-[#2D6A4F] transition group">
              <div className="w-12 h-12 rounded-xl bg-[#2D6A4F] text-white flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-6 h-6 text-[#52B788]" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {t("feat3Title")}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                {t("feat3Desc")}
              </p>
            </div>

            {/* Feat 4 */}
            <div className="card-cream p-6 rounded-2xl hover:border-[#2D6A4F] transition group">
              <div className="w-12 h-12 rounded-xl bg-[#2D6A4F] text-white flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <CheckCircle className="w-6 h-6 text-[#52B788]" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {t("feat4Title")}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                {t("feat4Desc")}
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container-custom">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold text-[#2D6A4F] uppercase tracking-wider bg-[#2D6A4F]/10 px-3 py-1 rounded-full">
            Transparent Process
          </span>
          <h2 className="text-3xl font-extrabold text-[#1B4332] font-['Poppins'] mt-3">
            {t("howItWorksTitle")}
          </h2>
          <p className="text-sm text-gray-600 mt-2">
            {t("howItWorksSubtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          
          {/* Step 1 */}
          <div className="card bg-white p-6 rounded-2xl relative">
            <div className="w-9 h-9 rounded-full bg-[#2D6A4F] text-white font-extrabold text-sm flex items-center justify-center mb-4">
              1
            </div>
            <h3 className="text-base font-bold text-gray-900 mb-2">{t("step1Title")}</h3>
            <p className="text-xs text-gray-600 leading-relaxed">{t("step1Desc")}</p>
          </div>

          {/* Step 2 */}
          <div className="card bg-white p-6 rounded-2xl relative">
            <div className="w-9 h-9 rounded-full bg-[#2D6A4F] text-white font-extrabold text-sm flex items-center justify-center mb-4">
              2
            </div>
            <h3 className="text-base font-bold text-gray-900 mb-2">{t("step2Title")}</h3>
            <p className="text-xs text-gray-600 leading-relaxed">{t("step2Desc")}</p>
          </div>

          {/* Step 3 */}
          <div className="card bg-white p-6 rounded-2xl relative">
            <div className="w-9 h-9 rounded-full bg-[#2D6A4F] text-white font-extrabold text-sm flex items-center justify-center mb-4">
              3
            </div>
            <h3 className="text-base font-bold text-gray-900 mb-2">{t("step3Title")}</h3>
            <p className="text-xs text-gray-600 leading-relaxed">{t("step3Desc")}</p>
          </div>

          {/* Step 4 */}
          <div className="card bg-white p-6 rounded-2xl relative">
            <div className="w-9 h-9 rounded-full bg-[#2D6A4F] text-white font-extrabold text-sm flex items-center justify-center mb-4">
              4
            </div>
            <h3 className="text-base font-bold text-gray-900 mb-2">{t("step4Title")}</h3>
            <p className="text-xs text-gray-600 leading-relaxed">{t("step4Desc")}</p>
          </div>

        </div>
      </section>

      {/* RECENT REPORTS GRID */}
      <section className="container-custom">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold text-[#2D6A4F] uppercase tracking-wider bg-[#2D6A4F]/10 px-3 py-1 rounded-full">
              Live Feed
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1B4332] font-['Poppins'] mt-2">
              Recent Community Reports
            </h2>
            <p className="text-xs sm:text-sm text-gray-600">
              Live updates directly logged into municipal queues.
            </p>
          </div>

          <Link
            to="/track"
            className="btn-subtle self-start sm:self-auto text-xs font-semibold py-2 px-3.5"
          >
            <span>View All Reports & Map</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {recentReports.length === 0 ? (
          <div className="card text-center py-12">
            <Droplets className="w-12 h-12 text-[#2D6A4F] mx-auto mb-3 opacity-40" />
            <h4 className="text-base font-bold text-gray-800">No reports logged yet</h4>
            <p className="text-xs text-gray-500 mt-1 mb-4">Be the first citizen to report a stagnant water issue in your area.</p>
            <Link to="/report" className="btn-primary text-xs mx-auto">
              Report an Issue
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentReports.map((report) => (
              <ReportCard key={report.report_id} report={report} />
            ))}
          </div>
        )}
      </section>

      {/* MOSQUITO PREVENTION TIPS CARDS */}
      <section className="bg-[#FAF3E0] py-8">
        <div className="container-custom">
          <div className="bg-gradient-to-br from-[#2D6A4F] to-[#1B4332] text-white rounded-3xl p-8 sm:p-12 shadow-xl border border-[#2D6A4F]">
            
            <div className="max-w-2xl mb-8">
              <span className="text-xs font-bold uppercase tracking-wider text-[#52B788] bg-white/10 px-3 py-1 rounded-full">
                Public Health Advisory
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-['Poppins'] mt-3 text-white">
                {t("preventionTitle")}
              </h2>
              <p className="text-xs sm:text-sm text-white/80 mt-2">
                {t("preventionSubtitle")}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15">
                <div className="text-2xl mb-2">🪣</div>
                <h4 className="font-bold text-sm mb-1 text-white">{t("tip1Title")}</h4>
                <p className="text-xs text-white/80 leading-relaxed">{t("tip1Desc")}</p>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15">
                <div className="text-2xl mb-2">🚰</div>
                <h4 className="font-bold text-sm mb-1 text-white">{t("tip2Title")}</h4>
                <p className="text-xs text-white/80 leading-relaxed">{t("tip2Desc")}</p>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15">
                <div className="text-2xl mb-2">🚧</div>
                <h4 className="font-bold text-sm mb-1 text-white">{t("tip3Title")}</h4>
                <p className="text-xs text-white/80 leading-relaxed">{t("tip3Desc")}</p>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15">
                <div className="text-2xl mb-2">🧪</div>
                <h4 className="font-bold text-sm mb-1 text-white">{t("tip4Title")}</h4>
                <p className="text-xs text-white/80 leading-relaxed">{t("tip4Desc")}</p>
              </div>

            </div>

            <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs text-white/75">
                Have you noticed heavy mosquito larvae swarms? Log a High-Priority report now.
              </span>
              <Link
                to="/report"
                className="btn-cream-green text-xs px-5 py-2.5"
              >
                Report Vector Hotspot →
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* FAQS ACCORDION */}
      <section className="container-custom">
        <div className="text-center mb-10 max-w-3xl mx-auto">
          <h2 className="text-3xl font-extrabold text-[#1B4332] font-['Poppins']">
            {t("faqTitle")}
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 mt-2">
            Common questions regarding community reporting, municipal routing, and privacy.
          </p>
        </div>

        <div className="space-y-3 max-w-5xl mx-auto">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div 
                key={idx} 
                className="card bg-white p-0 rounded-xl overflow-hidden border border-[#E2D9C8]"
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF3E0]/40 transition"
                >
                  <span className="font-bold text-sm text-gray-800">{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#2D6A4F] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-1 text-xs text-gray-600 leading-relaxed border-t border-gray-100 bg-[#FFFDF9]">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

    </div>
  );
}
