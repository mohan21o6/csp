import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, AlertTriangle, Droplets, CheckCircle, PhoneCall, Info } from "lucide-react";

export default function PreventionPage() {
  return (
    <div className="container-custom max-w-4xl py-8 sm:py-12 space-y-10">
      
      {/* Header */}
      <div>
        <span className="text-xs font-bold text-[#2D6A4F] uppercase tracking-wider bg-[#2D6A4F]/10 px-3 py-1 rounded-full">
          Public Health & Vector Control Guide
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1B4332] font-['Poppins'] mt-3">
          Mosquito Breeding & Water Stagnation Prevention
        </h1>
        <p className="text-sm text-gray-600 mt-2 max-w-2xl leading-relaxed">
          Comprehensive civic guidelines to eliminate standing water hazards and protect neighborhoods from Dengue, Malaria, and Chikungunya.
        </p>
      </div>

      {/* 4 Pillars of Prevention */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Pillar 1 */}
        <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#2D6A4F]/10 text-[#2D6A4F] flex items-center justify-center font-bold text-2xl">
            🪣
          </div>
          <h3 className="font-bold text-base text-gray-900">1. Domestic Source Reduction (Dry Day Weekly)</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            Aedes aegypti mosquitoes (dengue vectors) breed in clean standing water in domestic containers. Observe a "Dry Day" every Sunday to scrub and invert:
          </p>
          <ul className="text-xs text-gray-600 space-y-1.5 list-disc pl-4">
            <li>Desert air coolers and condensate trays</li>
            <li>Flower pot saucers and ornamental plant vases</li>
            <li>Broken coconut shells, discarded tires, and tin cans</li>
            <li>Uncovered plastic buckets and drums</li>
          </ul>
        </div>

        {/* Pillar 2 */}
        <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#2D6A4F]/10 text-[#2D6A4F] flex items-center justify-center font-bold text-2xl">
            🚧
          </div>
          <h3 className="font-bold text-base text-gray-900">2. Stormwater Drains & Culvert Maintenance</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            Culex mosquitoes flourish in dirty, foul-smelling stagnant wastewater. Key actions:
          </p>
          <ul className="text-xs text-gray-600 space-y-1.5 list-disc pl-4">
            <li>Never dump plastic carry bags or thermocol into roadside drains</li>
            <li>Keep concrete culvert covers unobstructed for desilting machinery</li>
            <li>Report cracked manholes and overflowing greywater on StagniSafe</li>
            <li>Ensure slope gradient towards municipal trunk sewers</li>
          </ul>
        </div>

        {/* Pillar 3 */}
        <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#2D6A4F]/10 text-[#2D6A4F] flex items-center justify-center font-bold text-2xl">
            🏗️
          </div>
          <h3 className="font-bold text-base text-gray-900">3. Construction Sites & Open Basements</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            Excavation pits and curing water tanks are major vector amplifiers:
          </p>
          <ul className="text-xs text-gray-600 space-y-1.5 list-disc pl-4">
            <li>Site supervisors must operate daily de-watering submersible pumps</li>
            <li>Apply MLO (Mosquito Larvicidal Oil) across foundation water</li>
            <li>Introduce Gambusia affinis or Guppy fish in permanent water reservoirs</li>
            <li>Ward officers will penalize unattended stagnant basement water</li>
          </ul>
        </div>

        {/* Pillar 4 */}
        <div className="card bg-white p-6 rounded-2xl border border-[#E2D9C8] space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#2D6A4F]/10 text-[#2D6A4F] flex items-center justify-center font-bold text-2xl">
            🧪
          </div>
          <h3 className="font-bold text-base text-gray-900">4. Municipal Chemical & Bio-Larvicides</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            Municipal vector wings deploy government-approved biocides:
          </p>
          <ul className="text-xs text-gray-600 space-y-1.5 list-disc pl-4">
            <li><strong>Temephos 50% EC:</strong> Organophosphate larvicide for non-potable drains</li>
            <li><strong>Bacillus thuringiensis israelensis (BTI):</strong> Biological larvicide targeting mosquito pupae</li>
            <li><strong>Pyrethrum Fogging:</strong> Adult mosquito knock-down during epidemic outbreaks</li>
          </ul>
        </div>

      </div>

      {/* Call to action */}
      <div className="p-8 bg-[#2D6A4F] text-white rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h3 className="text-xl font-bold font-['Poppins']">Have you spotted standing water in your street?</h3>
          <p className="text-xs text-white/80 mt-1 max-w-md">
            Don't let it become a mosquito breeding hotspot. Take a photo and pinpoint the location on StagniSafe.
          </p>
        </div>
        <Link to="/report" className="btn-secondary bg-[#FAF3E0] text-[#1B4332] text-xs font-bold py-3 px-6 shrink-0 hover:bg-white border-0">
          Report Stagnant Water Now &rarr;
        </Link>
      </div>

    </div>
  );
}
