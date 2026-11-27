import React, { useState } from "react";
import { X, User, Lock, Mail, Phone, ShieldCheck, UserCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../i18n/LanguageContext";

export default function AuthModal({ isOpen, onClose }) {
  const { login, register, switchRole } = useAuth();
  const { t } = useLanguage();

  const [mode, setMode] = useState("login"); // "login" or "register"
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "login") {
        await login({ email_or_phone: emailOrPhone, password });
      } else {
        await register({
          full_name: fullName,
          email: emailOrPhone.includes("@") ? emailOrPhone : undefined,
          phone: phone || (!emailOrPhone.includes("@") ? emailOrPhone : undefined),
          password
        });
      }
      onClose();
    } catch (err) {
      setError(err.message || "Authentication failed. Please check credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (email, roleTitle) => {
    setError("");
    setLoading(true);
    try {
      await switchRole(email);
      onClose();
    } catch (err) {
      setError(`Failed to sign in as ${roleTitle}: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-[#E2D9C8] relative my-auto max-h-[92vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 transition"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-5 sm:mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#2D6A4F] text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-[#2D6A4F]/20">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 font-['Poppins']">
            {mode === "login" ? t("loginTitle") : t("registerTitle")}
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Access citizen reporting history and municipal resolution logs
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <div className="form-group mb-0">
              <label className="form-label text-xs">
                {t("lblFullName")} <span className="required">*</span>
              </label>
              <div className="form-input-icon-wrapper">
                <User className="form-icon" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ramesh Chandra"
                  className="form-input text-xs"
                />
              </div>
            </div>
          )}

          <div className="form-group mb-0">
            <label className="form-label text-xs">
              {t("lblEmailOrPhone")} <span className="required">*</span>
            </label>
            <div className="form-input-icon-wrapper">
              <Mail className="form-icon" />
              <input
                type="text"
                required
                value={emailOrPhone}
                onChange={(e) => setEmailOrPhone(e.target.value)}
                placeholder="name@example.com or 9876543210"
                className="form-input text-xs"
              />
            </div>
          </div>

          {mode === "register" && (
            <div className="form-group mb-0">
              <label className="form-label text-xs">Mobile Phone Number</label>
              <div className="form-input-icon-wrapper">
                <Phone className="form-icon" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="form-input text-xs"
                />
              </div>
            </div>
          )}

          <div className="form-group mb-0">
            <label className="form-label text-xs">
              {t("lblPassword")} <span className="required">*</span>
            </label>
            <div className="form-input-icon-wrapper">
              <Lock className="form-icon" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="form-input text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-2.5 text-xs font-bold mt-2"
          >
            {loading ? "Processing..." : mode === "login" ? t("btnSignIn") : t("btnRegister")}
          </button>
        </form>

        {/* Toggle mode */}
        <div className="mt-4 text-center text-xs text-gray-500">
          {mode === "login" ? (
            <span>
              {t("noAccountPrompt")}{" "}
              <button
                type="button"
                onClick={() => setMode("register")}
                className="text-[#2D6A4F] font-bold hover:underline"
              >
                {t("btnRegister")}
              </button>
            </span>
          ) : (
            <span>
              {t("haveAccountPrompt")}{" "}
              <button
                type="button"
                onClick={() => setMode("login")}
                className="text-[#2D6A4F] font-bold hover:underline"
              >
                {t("btnSignIn")}
              </button>
            </span>
          )}
        </div>

        {/* Quick Demo Login Section */}
        <div className="mt-5 pt-4 border-t border-gray-100">
          <div className="text-[11px] font-bold text-gray-600 uppercase tracking-wider mb-2 text-center">
            ⚡ {t("quickDemoLogin")}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleQuickDemo("citizen@stagnisafe.org", "Citizen")}
              className="p-2.5 sm:p-2 rounded-lg border border-[#E2D9C8] hover:border-[#2D6A4F] hover:bg-[#FAF3E0] text-left transition w-full"
            >
              <div className="font-bold text-[#1F2937]">👤 Citizen</div>
              <div className="text-[10px] text-gray-500">Rohan Sharma</div>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemo("ward.officer@stagnisafe.org", "Ward Officer")}
              className="p-2.5 sm:p-2 rounded-lg border border-[#E2D9C8] hover:border-[#2D6A4F] hover:bg-[#FAF3E0] text-left transition w-full"
            >
              <div className="font-bold text-[#2D6A4F]">🛡️ Ward Officer</div>
              <div className="text-[10px] text-gray-500">Pedda Amiram Ward (West Godavari)</div>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemo("municipal.admin@stagnisafe.org", "Municipal Admin")}
              className="p-2.5 sm:p-2 rounded-lg border border-[#E2D9C8] hover:border-[#2D6A4F] hover:bg-[#FAF3E0] text-left transition w-full"
            >
              <div className="font-bold text-[#1B4332]">🏛️ Municipal Admin</div>
              <div className="text-[10px] text-gray-500">Dr. Ananya Reddy (VMC)</div>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemo("collector@stagnisafe.org", "District Collector")}
              className="p-2.5 sm:p-2 rounded-lg border border-[#E2D9C8] hover:border-[#2D6A4F] hover:bg-[#FAF3E0] text-left transition w-full"
            >
              <div className="font-bold text-[#4F46E5]">🎖️ District Collector</div>
              <div className="text-[10px] text-gray-500">Rajesh Verma IAS</div>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
