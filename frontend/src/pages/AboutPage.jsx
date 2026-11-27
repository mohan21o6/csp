import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Droplet, Users, HeartHandshake, CheckCircle2 } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="container-custom py-8 sm:py-12 space-y-10">
      
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2D6A4F] mb-1">
          <Droplet className="w-4 h-4" />
          <span>About the Civic Initiative</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1B4332] font-['Poppins']">
          About StagniSafe
        </h1>
        <p className="text-sm sm:text-base text-gray-600 mt-2 max-w-3xl leading-relaxed">
          Clean Communities • Healthy Tomorrow — A collaborative civic technology platform built to eliminate stagnant water hazards across neighborhoods.
        </p>
      </div>

      {/* Mission */}
      <div className="card bg-white p-8 rounded-2xl border border-[#E2D9C8] space-y-4">
        <h2 className="text-xl font-bold text-gray-900 font-['Poppins']">Our Civic Mission</h2>
        <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
          Stagnant water on roads, blocked stormwater channels, overflowing manholes, and open construction basements create fertile breeding grounds for vector mosquitoes transmitting Dengue, Malaria, and Chikungunya.
        </p>
        <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
          Traditional municipal grievance hotlines often suffer from imprecise location descriptions and lack of visual evidence. <strong>StagniSafe</strong> solves this by equipping citizens with instant photo reporting, Leaflet map pinpoints, and an automated risk-priority engine, connecting reports directly to the relevant Ward Officers, Sanitary Inspectors, and District Collectors.
        </p>
      </div>

      {/* Stakeholder Roles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#2D6A4F]/10 text-[#2D6A4F] flex items-center justify-center font-bold text-lg mb-2">
            👤
          </div>
          <h3 className="font-bold text-sm text-gray-900">For Citizens</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            2-minute reporting with GPS map pins, anonymous reporting mode, and transparent public resolution timelines.
          </p>
        </div>

        <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#2D6A4F]/10 text-[#2D6A4F] flex items-center justify-center font-bold text-lg mb-2">
            🛡️
          </div>
          <h3 className="font-bold text-sm text-gray-900">For Ward Officers</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            Geo-located dispatch console, instant inspection verification, sanitation crew deployment, and proof upload.
          </p>
        </div>

        <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#2D6A4F]/10 text-[#2D6A4F] flex items-center justify-center font-bold text-lg mb-2">
            🏛️
          </div>
          <h3 className="font-bold text-sm text-gray-900">For District Collectors</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            High-level oversight of recurring hotspots, ward compliance metrics, SLA violation monitoring, and CSV audits.
          </p>
        </div>

      </div>

      {/* Civic Responsibility Notice */}
      <div className="p-6 bg-[#FAF3E0] rounded-2xl border border-[#E2D9C8] text-xs text-gray-700 leading-relaxed space-y-2">
        <h4 className="font-bold text-gray-900 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#2D6A4F]" />
          <span>Responsible Civic Engagement & Data Protection</span>
        </h4>
        <p>
          StagniSafe ensures reporter privacy. Personal contact details are protected and never displayed publicly. All civic reports are routed to municipal authorities in good faith for public health and drainage sanitation improvement.
        </p>
      </div>

    </div>
  );
}
