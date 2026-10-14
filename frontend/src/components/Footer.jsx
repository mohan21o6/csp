import React from "react";
import { Link } from "react-router-dom";
import { PhoneCall, ShieldAlert, Heart, ExternalLink } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#1B4332] text-[#FAF3E0] pt-14 pb-8 border-t-4 border-[#2D6A4F]">
      <div className="container-custom">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#2D6A4F]/60">
          
          {/* Brand & Mission */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#52B788] flex items-center justify-center text-[#1B4332] shadow-sm">
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" fill="#1B4332" />
                  <path d="M12 8c2.5 2.5 3 6.5 1 9-2-2.5-1.5-6.5-1-9z" fill="#FAF3E0" />
                </svg>
              </div>
              <span className="text-2xl font-bold font-['Poppins'] tracking-tight text-white">
                StagniSafe
              </span>
            </div>
            <p className="text-xs text-[#FAF3E0]/80 leading-relaxed mb-4">
              {t("footerDesc")}
            </p>
            <div className="inline-flex items-center gap-2 bg-[#2D6A4F] text-[#FAF3E0] px-3 py-1.5 rounded-lg text-xs font-semibold">
              <PhoneCall className="w-3.5 h-3.5 text-[#52B788]" />
              <span>{t("footerHelpline")}</span>
            </div>
          </div>

          {/* Quick Nav */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[#52B788] mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-xs text-[#FAF3E0]/80">
              <li>
                <Link to="/" className="hover:text-white transition">Home</Link>
              </li>
              <li>
                <Link to="/report" className="hover:text-white transition font-medium text-[#D8F3DC]">
                  Report Stagnant Water Issue
                </Link>
              </li>
              <li>
                <Link to="/track" className="hover:text-white transition">Track Reports & Interactive Map</Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-white transition">Municipal Admin Dashboard</Link>
              </li>
              <li>
                <Link to="/prevention" className="hover:text-white transition">Mosquito Prevention Guide</Link>
              </li>
            </ul>
          </div>

          {/* Disease Prevention & Civic Tips */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[#52B788] mb-4">
              Vector Control & Safety
            </h4>
            <ul className="space-y-2 text-xs text-[#FAF3E0]/80">
              <li className="flex items-start gap-2">
                <span className="text-[#52B788] mt-0.5">•</span>
                <span>Drain discarded tires, flower pots, and desert coolers weekly.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#52B788] mt-0.5">•</span>
                <span>Report open storm culverts to avoid localized dengue clusters.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#52B788] mt-0.5">•</span>
                <span>Seek rapid antigen testing at PHCs for sudden high fever or joint pain.</span>
              </li>
            </ul>
          </div>

          {/* Administration & Official Notice */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[#52B788] mb-4">
              Civic Technology Portal
            </h4>
            <div className="bg-[#2D6A4F]/40 border border-[#2D6A4F] p-3.5 rounded-xl text-xs text-[#FAF3E0]/90 leading-relaxed mb-3">
              <ShieldAlert className="w-4 h-4 text-[#52B788] mb-1.5" />
              <span>
                Connecting citizens with Ward Officers, Municipal Commissioners, and District Collectors for prompt de-watering and bio-larviciding.
              </span>
            </div>
            <div className="text-[11px] text-[#FAF3E0]/60">
              Platform SLA standard: 48h for Critical risk zones.
            </div>
          </div>

        </div>

        {/* Bottom Credits & Disclaimer */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF3E0]/60">
          <div>
            © {new Date().getFullYear()} StagniSafe. {t("footerRights")}
          </div>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-white transition">About Platform</Link>
            <span className="text-[#2D6A4F]">•</span>
            <span>Privacy & Public Safety</span>
            <span className="text-[#2D6A4F]">•</span>
            <span>Andhra Pradesh & National Municipal Standards</span>
          </div>
        </div>

      </div>
    </footer>
  );
}

