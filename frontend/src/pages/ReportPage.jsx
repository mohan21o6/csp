import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { 
  AlertTriangle, 
  MapPin, 
  Upload, 
  X, 
  CheckCircle2, 
  LocateFixed, 
  Info, 
  Printer, 
  Share2, 
  ArrowRight,
  ShieldAlert,
  Sparkles,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import confetti from "canvas-confetti";
import { useLanguage } from "../i18n/LanguageContext";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import ReportMap from "../components/ReportMap";

const WARDS = [
  "Ward 1 - Suryaraopet, Vijayawada",
  "Ward 5 - Governorpet, Vijayawada",
  "Ward 10 - Benz Circle, Vijayawada",
  "Ward 15 - Moghalrajpuram, Vijayawada",
  "Ward 20 - Gajuwaka, Visakhapatnam",
  "Ward 25 - Seethammadhara, Visakhapatnam",
  "Ward 30 - Arundalpet, Guntur",
  "Ward 35 - Jagannaickpur, Kakinada",
  "Pedda Amiram Ward - West Godavari",
  "Other Ward / Gram Panchayat"
];

const CATEGORIES = [
  "Stagnant Water",
  "Waterlogging",
  "Blocked Drain",
  "Mosquito Breeding",
  "Foul Smell",
  "Overflowing Drain",
  "Construction-Site Water",
  "Other Sanitation Issue"
];

const POPULATION_DENSITIES = [
  "High (Market / Slum / Commercial / Transit Zone)",
  "Medium (Dense Residential Neighborhood)",
  "Low (Open Land / Periphery / Rural)"
];

export default function ReportPage() {
  const { t, currentLang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Form State
  const [category, setCategory] = useState("Stagnant Water");
  const [description, setDescription] = useState("");
  const [state, setState] = useState("Andhra Pradesh");
  const [district, setDistrict] = useState("Krishna");
  const [municipality, setMunicipality] = useState("Vijayawada Municipal Corporation");
  const [ward, setWard] = useState("Ward 10 - Benz Circle, Vijayawada");
  const [locality, setLocality] = useState("");
  const [landmark, setLandmark] = useState("");
  
  // Coordinates & Map Pin
  const [coordinates, setCoordinates] = useState({ lat: 16.5062, lng: 80.6480 });
  const [geoLocating, setGeoLocating] = useState(false);
  const [geoError, setGeoError] = useState("");

  // Priority & Severity Assessment
  const [standingDays, setStandingDays] = useState(2);
  const [waterDepth, setWaterDepth] = useState("Around ankle deep (3-6 inches)");
  const [nearSensitive, setNearSensitive] = useState(false);
  const [populationDensity, setPopulationDensity] = useState("Medium (Dense Residential Neighborhood)");
  const [priority, setPriority] = useState("Medium");
  const [suggestedPriorityInfo, setSuggestedPriorityInfo] = useState(null);
  const [showPriorityDetails, setShowPriorityDetails] = useState(false);

  // Reporter & Privacy
  const [anonymous, setAnonymous] = useState(false);
  const [reporterName, setReporterName] = useState(user?.full_name || "");
  const [reporterPhone, setReporterPhone] = useState(user?.phone || "");
  const [consent, setConsent] = useState(false);

  // Photos
  const [photos, setPhotos] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState([]);

  // Submission Flow
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedReport, setSubmittedReport] = useState(null);

  // Recalculate Suggested Priority whenever inputs change
  useEffect(() => {
    async function fetchSuggestion() {
      try {
        const res = await api.suggestPriority({
          category,
          duration_days: standingDays,
          near_sensitive: nearSensitive,
          water_depth: waterDepth,
          population_density: populationDensity,
          ward: ward || undefined,
          locality: locality || undefined
        });
        setSuggestedPriorityInfo(res);
        if (res.suggested_priority) {
          setPriority(res.suggested_priority);
        }
      } catch (err) {
        console.warn("Priority calculation error:", err);
      }
    }
    const timer = setTimeout(fetchSuggestion, 200);
    return () => clearTimeout(timer);
  }, [category, standingDays, nearSensitive, waterDepth, populationDensity, ward, locality]);

  // Handle Photo Selection
  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    if (photos.length + files.length > 5) {
      alert("Maximum 5 photos allowed.");
      return;
    }

    const newPhotos = [...photos, ...files];
    setPhotos(newPhotos);

    const newPreviews = files.map(file => URL.createObjectURL(file));
    setPhotoPreviews(prev => [...prev, ...newPreviews]);
  };

  const removePhoto = (idx) => {
    setPhotos(photos.filter((_, i) => i !== idx));
    setPhotoPreviews(photoPreviews.filter((_, i) => i !== idx));
  };

  // Browser GPS Location Permission & Detection
  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      setGeoError("Geolocation is not supported by your browser.");
      return;
    }

    setGeoLocating(true);
    setGeoError("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoordinates({ lat: Number(latitude.toFixed(5)), lng: Number(longitude.toFixed(5)) });
        setGeoLocating(false);
      },
      (err) => {
        setGeoLocating(false);
        if (err.code === 1) {
          setGeoError("Location permission denied. Please click on the map to place your pin.");
        } else {
          setGeoError("Unable to retrieve location. Please select your pin manually on the map.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Map Click or Marker Dragged
  const handleMapLocationSelect = (lat, lng) => {
    setCoordinates({ lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) });
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!ward) {
      setSubmitError("Please select a ward.");
      return;
    }

    if (!locality.trim()) {
      setSubmitError("Please provide locality or street address.");
      return;
    }

    if (!description.trim()) {
      setSubmitError("Please write a brief description of the stagnant water issue.");
      return;
    }

    if (!consent) {
      setSubmitError("Please check the consent box to confirm the report details.");
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("issue_category", category);
      formData.append("description", description.trim());
      formData.append("ward", ward);
      formData.append("locality", locality.trim());
      formData.append("landmark", landmark.trim());
      formData.append("latitude", coordinates.lat);
      formData.append("longitude", coordinates.lng);
      formData.append("state", state);
      formData.append("district", district);
      formData.append("municipality", municipality);
      formData.append("priority", priority);
      formData.append("anonymous", anonymous ? "true" : "false");
      formData.append("reporter_name", anonymous ? "" : reporterName);
      formData.append("reporter_phone", anonymous ? "" : reporterPhone);
      formData.append("preferred_language", currentLang);
      formData.append("near_sensitive_location", nearSensitive ? "true" : "false");
      formData.append("estimated_water_depth", waterDepth);
      formData.append("standing_duration_days", standingDays);
      formData.append("population_density", populationDensity);

      photos.forEach((photo) => {
        formData.append("photos", photo);
      });

      const res = await api.submitReport(formData);

      // Trigger Confetti Celebration!
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#2D6A4F", "#52B788", "#FAF3E0", "#D8F3DC"]
        });
      } catch (cErr) {
        // ignore confetti fail
      }

      setSubmittedReport(res);
      window.scrollTo({ top: 0, behavior: "smooth" });

    } catch (err) {
      setSubmitError(err.message || "Failed to submit report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Printable acknowledgment
  const handlePrint = () => {
    window.print();
  };

  // Success Acknowledgment View
  if (submittedReport) {
    return (
      <div className="container-custom max-w-2xl py-12">
        <div className="card bg-white p-8 rounded-2xl border-2 border-[#2D6A4F] shadow-xl text-center space-y-6">
          
          <div className="w-16 h-16 rounded-full bg-[#D8F3DC] text-[#2D6A4F] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-bold text-[#2D6A4F] uppercase tracking-wider bg-[#2D6A4F]/10 px-3 py-1 rounded-full">
              Civic Report Logged
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1B4332] font-['Poppins'] mt-2">
              Report Submitted Successfully!
            </h1>
            <p className="text-xs text-gray-600 mt-1">
              Your issue has been recorded and assigned to the municipal ward queue.
            </p>
          </div>

          {/* Printable Ticket Box */}
          <div className="bg-[#FAF3E0] p-6 rounded-xl border border-[#E2D9C8] text-left space-y-3 font-mono text-xs">
            <div className="flex justify-between border-b border-[#E2D9C8] pb-2">
              <span className="text-gray-500">Report Tracking ID:</span>
              <strong className="text-base text-[#1B4332] font-bold">{submittedReport.report_id}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Initial Status:</span>
              <span className="badge badge-submitted">{submittedReport.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Assigned Priority:</span>
              <strong className="text-red-700">{submittedReport.priority}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Jurisdiction Ward:</span>
              <span>{submittedReport.ward}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">SLA Response Window:</span>
              <span className="text-[#2D6A4F] font-bold">Within 24 to 48 Hours</span>
            </div>
          </div>

          <div className="text-xs text-gray-500">
            Keep this Report ID to track resolution progress or check updates from the ward sanitary inspector.
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={`/report/${submittedReport.report_id}`}
              className="btn-primary text-xs py-2.5 px-5"
            >
              <span>Track this Report Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              onClick={handlePrint}
              className="btn-secondary text-xs py-2.5 px-4"
            >
              <Printer className="w-4 h-4" />
              <span>Print Acknowledgment</span>
            </button>

            <button
              onClick={() => {
                setSubmittedReport(null);
                setDescription("");
                setPhotos([]);
                setPhotoPreviews([]);
                setConsent(false);
              }}
              className="btn-subtle text-xs py-2.5 px-4"
            >
              Submit Another Report
            </button>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="container-custom py-8 sm:py-12">
      
      {/* Page Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2D6A4F] mb-1">
          <AlertTriangle className="w-4 h-4" />
          <span>Panel 2 • Citizen Reporting Form</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1B4332] font-['Poppins']">
          {t("reportFormTitle")}
        </h1>
        <p className="text-sm text-gray-600 mt-1 max-w-2xl">
          {t("reportFormSubtitle")}
        </p>
      </div>

      {submitError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Main Report Form */}
      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* SECTION 1: LOCATION & JURISDICTION */}
        <div className="card bg-white p-6 sm:p-8 rounded-2xl border border-[#E2D9C8] space-y-6">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <MapPin className="w-5 h-5 text-[#2D6A4F]" />
            <h2 className="text-lg font-bold text-gray-900 font-['Poppins']">
              {t("sectionLocation")}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="form-group">
              <label className="form-label text-xs">
                {t("lblState")} <span className="required">*</span>
              </label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="form-input text-xs"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label text-xs">
                {t("lblDistrict")} <span className="required">*</span>
              </label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="form-input text-xs"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label text-xs">
                {t("lblMunicipality")} <span className="required">*</span>
              </label>
              <input
                type="text"
                value={municipality}
                onChange={(e) => setMunicipality(e.target.value)}
                className="form-input text-xs"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label text-xs">
                {t("lblWard")} <span className="required">*</span>
              </label>
              <select
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                className="form-select text-xs"
                required
              >
                {WARDS.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="form-group">
              <label className="form-label text-xs">
                {t("lblLocality")} <span className="required">*</span>
              </label>
              <input
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. Road No. 12, MLA Colony"
                className="form-input text-xs"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label text-xs">
                Landmark / Nearby Identifiers
              </label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder={t("lblLandmarkHint")}
                className="form-input text-xs"
              />
            </div>

          </div>

          {/* Interactive Leaflet Location Picker */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <label className="form-label text-xs mb-0">
                <span>Pinpoint Exact Location on Map</span>
                <span className="text-[11px] text-gray-500 font-normal">
                  ({t("btnClickMapPin")})
                </span>
              </label>

              <button
                type="button"
                onClick={handleDetectGPS}
                disabled={geoLocating}
                className="btn-subtle text-xs py-1.5 px-3 self-start sm:self-auto"
              >
                <LocateFixed className="w-3.5 h-3.5 text-[#2D6A4F]" />
                <span>{geoLocating ? "Detecting GPS..." : t("btnDetectLocation")}</span>
              </button>
            </div>

            {geoError && (
              <div className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg mb-2 border border-amber-200">
                {geoError}
              </div>
            )}

            <ReportMap
              selectedLocation={coordinates}
              onLocationSelect={handleMapLocationSelect}
              interactivePin={true}
              height="340px"
              center={[coordinates.lat, coordinates.lng]}
              zoom={14}
            />

            <div className="mt-2 flex items-center justify-between text-[11px] text-gray-500 font-mono bg-gray-50 p-2 rounded-lg border border-gray-200">
              <span>Latitude: <strong>{coordinates.lat}</strong></span>
              <span>Longitude: <strong>{coordinates.lng}</strong></span>
            </div>
          </div>

        </div>

        {/* SECTION 2: ISSUE DETAILS & SEVERITY */}
        <div className="card bg-white p-6 sm:p-8 rounded-2xl border border-[#E2D9C8] space-y-6">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <AlertTriangle className="w-5 h-5 text-[#2D6A4F]" />
            <h2 className="text-lg font-bold text-gray-900 font-['Poppins']">
              {t("sectionDetails")}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="form-group">
              <label className="form-label text-xs">
                {t("lblCategory")} <span className="required">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="form-select text-xs"
                required
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label text-xs">
                {t("lblDurationDays")}
              </label>
              <select
                value={standingDays}
                onChange={(e) => setStandingDays(Number(e.target.value))}
                className="form-select text-xs"
              >
                <option value={1}>1 day (Recent rainfall / fresh water)</option>
                <option value={2}>2 - 3 days (Beginning of odor)</option>
                <option value={5}>4 - 7 days (Larvae emerging)</option>
                <option value={10}>Over 1 week (Heavy stagnation & green algae)</option>
                <option value={20}>Over 2 weeks (Critical continuous waterlogging)</option>
              </select>
            </div>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            <div className="form-group">
              <label className="form-label text-xs">
                {t("lblWaterDepth")}
              </label>
              <select
                value={waterDepth}
                onChange={(e) => setWaterDepth(e.target.value)}
                className="form-select text-xs"
              >
                <option value="Shallow puddle (< 3 inches)">Shallow puddle (&lt; 3 inches)</option>
                <option value="Around ankle deep (3-6 inches)">Around ankle deep (3-6 inches)</option>
                <option value="Knee deep waterlogging (1-2 feet)">Knee deep waterlogging (1-2 feet)</option>
                <option value="Over waist deep (> 3 feet pit)">Over waist deep (&gt; 3 feet pit / excavation)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label text-xs">
                Population Density & Exposure
              </label>
              <select
                value={populationDensity}
                onChange={(e) => setPopulationDensity(e.target.value)}
                className="form-select text-xs"
              >
                {POPULATION_DENSITIES.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label text-xs">
                {t("lblPriority")}
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="form-select text-xs font-semibold"
              >
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Priority</option>
                <option value="Critical">Critical Priority</option>
              </select>
            </div>

          </div>

          {/* Sensitive Location Proximity Checkbox */}
          <div className="p-3.5 bg-[#FAF3E0] rounded-xl border border-[#E2D9C8]">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={nearSensitive}
                onChange={(e) => setNearSensitive(e.target.checked)}
                className="mt-1 w-4 h-4 text-[#2D6A4F] rounded border-gray-300 focus:ring-[#2D6A4F]"
              />
              <div className="text-xs text-gray-700">
                <strong className="text-gray-900 block font-semibold">
                  {t("lblNearSensitive")}
                </strong>
                <span>
                  Locations near schools, hospitals, childcare centers, or bus stops are elevated to High / Critical priority for rapid bio-larvicide intervention.
                </span>
              </div>
            </label>
          </div>

          {/* Smart Priority Engine Calculation Card */}
          {suggestedPriorityInfo && (
            <div className="p-4 bg-white rounded-xl border border-gray-200 text-xs space-y-2 shadow-inner">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#2D6A4F] shrink-0" />
                  <div>
                    <span className="font-semibold text-gray-800">Deterministic Priority Assessment: </span>
                    <span className="font-bold text-[#2D6A4F] text-sm">{suggestedPriorityInfo.suggested_priority}</span>
                    <p className="text-[11px] text-gray-500 mt-0.5">{suggestedPriorityInfo.rationale}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md font-mono font-bold">
                    Risk Score: {suggestedPriorityInfo.score}/{suggestedPriorityInfo.max_possible_score || 24}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPriorityDetails(!showPriorityDetails)}
                    className="p-1 hover:bg-gray-100 rounded text-gray-500"
                    title="View itemized score breakdown"
                  >
                    {showPriorityDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Itemized Score Breakdown */}
              {showPriorityDetails && suggestedPriorityInfo.breakdown && (
                <div className="pt-2 border-t border-gray-100 space-y-1.5 animate-fade-in">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Transparent Factor Breakdown:
                  </span>
                  {suggestedPriorityInfo.breakdown.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between py-0.5 text-[11px]">
                      <span className="text-gray-700">
                        <strong>{item.factor}:</strong> {item.value} ({item.detail})
                      </span>
                      <span className="font-mono font-bold text-[#2D6A4F]">+{item.points} pts</span>
                    </div>
                  ))}
                  <div className="text-[10px] text-gray-400 pt-1 italic">
                    Methodology: {suggestedPriorityInfo.methodology}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <div className="form-group mb-0">
            <label className="form-label text-xs">
              {t("lblDescription")} <span className="required">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the stagnant water condition, mosquito larvae visibility, odor, and impacted lanes..."
              className="form-textarea text-xs"
            ></textarea>
            <span className="form-hint">
              Be specific about the water color, smell, or blocked drainage culvert.
            </span>
          </div>

        </div>

        {/* SECTION 3: PHOTOS & EVIDENCE */}
        <div className="card bg-white p-6 sm:p-8 rounded-2xl border border-[#E2D9C8] space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <Upload className="w-5 h-5 text-[#2D6A4F]" />
            <h2 className="text-lg font-bold text-gray-900 font-['Poppins']">
              {t("sectionMedia")}
            </h2>
          </div>

          <p className="text-xs text-gray-600">
            {t("lblPhotosHint")}
          </p>

          <label className="border-2 border-dashed border-[#2D6A4F]/40 hover:border-[#2D6A4F] rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer bg-[#FAF3E0]/40 hover:bg-[#FAF3E0] transition text-center">
            <Upload className="w-8 h-8 text-[#2D6A4F] mb-2" />
            <span className="text-xs font-bold text-[#2D6A4F]">{t("lblPhotos")}</span>
            <span className="text-[11px] text-gray-500 mt-1">Click to browse or drag and drop image files (Max 5 photos, 10MB each)</span>
            <input
              type="file"
              multiple
              accept="image/png, image/jpeg, image/jpg, image/webp"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </label>

          {/* Previews */}
          {photoPreviews.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {photoPreviews.map((preview, i) => (
                <div key={i} className="relative h-24 rounded-lg overflow-hidden border border-gray-200 group">
                  <img src={preview} alt="Evidence preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(i)}
                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-90 hover:opacity-100 shadow transition"
                    title="Remove Photo"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SECTION 4: REPORTER INFO & CONSENT */}
        <div className="card bg-white p-6 sm:p-8 rounded-2xl border border-[#E2D9C8] space-y-5">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <CheckCircle2 className="w-5 h-5 text-[#2D6A4F]" />
            <h2 className="text-lg font-bold text-gray-900 font-['Poppins']">
              {t("sectionContact")}
            </h2>
          </div>

          {/* Anonymous Toggle */}
          <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-[#2D6A4F] rounded border-gray-300 focus:ring-[#2D6A4F]"
              />
              <div className="text-xs text-gray-700">
                <strong className="text-gray-900 block font-semibold">{t("lblAnonymous")}</strong>
                <span className="text-[11px] text-gray-500">
                  Your identity and contact info will be shielded from public view. Only authorized ward inspectors can contact you if navigation details are required.
                </span>
              </div>
            </label>
          </div>

          {!anonymous && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="form-group mb-0">
                <label className="form-label text-xs">{t("lblReporterName")}</label>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="e.g. Rohan Sharma"
                  className="form-input text-xs"
                />
              </div>

              <div className="form-group mb-0">
                <label className="form-label text-xs">{t("lblReporterPhone")}</label>
                <input
                  type="tel"
                  value={reporterPhone}
                  onChange={(e) => setReporterPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="form-input text-xs"
                />
              </div>
            </div>
          )}

          {/* Consent Checkbox */}
          <div className="pt-2">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-[#2D6A4F] rounded border-gray-300 focus:ring-[#2D6A4F]"
              />
              <span className="text-xs text-gray-700 leading-relaxed font-medium">
                {t("lblConsent")}
              </span>
            </label>
          </div>

        </div>

        {/* Submit Button */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-gray-500">
            * All reports are subject to municipal verification by the ward sanitation cell.
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary text-sm py-3.5 px-8 w-full sm:w-auto shadow-lg shadow-[#2D6A4F]/25"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>{submitting ? t("submitting") : t("btnSubmitReport")}</span>
          </button>
        </div>

      </form>

    </div>
  );
}
