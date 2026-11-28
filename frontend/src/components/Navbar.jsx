import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { 
  Droplet, 
  MapPin, 
  PlusCircle, 
  BarChart3, 
  ShieldCheck, 
  Globe, 
  User, 
  LogOut, 
  Bell, 
  Menu, 
  X,
  FileText,
  ChevronDown
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export default function Navbar({ onOpenAuthModal }) {
  const { t, currentLang, setLanguage, supportedLanguages } = useLanguage();
  const { user, logout, isStaff } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user) {
      api.getNotifications()
        .then(data => {
          setNotifications(data || []);
          setUnreadCount(data ? data.filter(n => !n.is_read).length : 0);
        })
        .catch(err => console.warn("Failed to fetch notifications:", err));
    }
  }, [user, location.pathname]);

  const isActive = (path) => {
    if (path === "/" && location.pathname === "/") return true;
    if (path !== "/" && location.pathname.startsWith(path)) return true;
    return false;
  };

  const navLinks = [
    { to: "/", label: t("navHome") },
    { to: "/report", label: t("navReport"), highlight: true },
    { to: "/track", label: t("navTrack") },
    { to: "/dashboard", label: t("navDashboard") },
    { to: "/prevention", label: t("navPrevention") },
    { to: "/about", label: t("navAbout") },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#FAF3E0]/95 backdrop-blur-md border-b border-[#E2D9C8]">
      <div className="container-custom">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo & Tagline */}
          <Link to="/" className="flex items-center gap-3 group text-decoration-none">
            <div className="w-11 h-11 rounded-xl bg-[#2D6A4F] flex items-center justify-center text-white shadow-md shadow-[#2D6A4F]/20 group-hover:scale-105 transition-transform">
              <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" fill="#FAF3E0" />
                <path d="M12 8c2.5 2.5 3 6.5 1 9-2-2.5-1.5-6.5-1-9z" fill="#52B788" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-extrabold tracking-tight text-[#1B4332] font-['Poppins'] leading-none">
                Stagni<span className="text-[#2D6A4F]">Safe</span>
              </div>
              <p className="text-[11px] font-medium text-[#40916C] tracking-wide mt-1">
                {t("tagline")}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            {navLinks.map((link) => {
              const active = isActive(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-3 py-2 rounded-lg text-[0.925rem] font-medium transition-all ${
                    active
                      ? "text-[#2D6A4F] bg-[#2D6A4F]/10 font-semibold"
                      : "text-[#374151] hover:text-[#2D6A4F] hover:bg-[#FAF3E0]"
                  } ${link.highlight && !active ? "text-[#2D6A4F] font-semibold" : ""}`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="hidden sm:flex items-center gap-3">
            
            {/* Language Selector Dropdown */}
            <div className="relative">
              <button
                onClick={() => setLangMenuOpen(!langMenuOpen)}
                className="btn-subtle"
                aria-label="Select Language"
              >
                <Globe className="w-4 h-4 text-[#2D6A4F]" />
                <span className="font-semibold uppercase tracking-wider text-xs">
                  {currentLang}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
              </button>

              {langMenuOpen && (
                <div 
                  className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-[#E2D9C8] py-2 z-50 animate-fade-in"
                  onMouseLeave={() => setLangMenuOpen(false)}
                >
                  <div className="px-3 py-1.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                    Choose Language
                  </div>
                  {supportedLanguages.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => {
                        setLanguage(l.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between hover:bg-[#FAF3E0] transition-colors ${
                        currentLang === l.code ? "text-[#2D6A4F] font-bold bg-[#FAF3E0]/70" : "text-gray-700"
                      }`}
                    >
                      <span>{l.nativeName}</span>
                      <span className="text-xs text-gray-400 font-mono">[{l.code.toUpperCase()}]</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications (if user logged in) */}
            {user && (
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="p-2 rounded-lg text-gray-600 hover:text-[#2D6A4F] hover:bg-white/80 transition-colors relative"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
                  )}
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full"></span>
                  )}
                </button>

                {notificationsOpen && (
                  <div 
                    className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-[#E2D9C8] py-2 z-50 max-h-96 overflow-y-auto animate-fade-in"
                    onMouseLeave={() => setNotificationsOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                      <span className="font-semibold text-sm text-gray-800">Notifications</span>
                      <span className="text-xs bg-[#2D6A4F]/10 text-[#2D6A4F] px-2 py-0.5 rounded-full font-medium">
                        {unreadCount} unread
                      </span>
                    </div>
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-sm text-gray-500">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`px-4 py-3 border-b border-gray-50 hover:bg-[#FAF3E0]/50 transition cursor-pointer ${
                            !n.is_read ? "bg-[#FAF3E0]/30" : ""
                          }`}
                          onClick={() => {
                            api.markNotificationRead(n.id);
                            if (n.report_id) navigate(`/report/${n.report_id}`);
                            setNotificationsOpen(false);
                          }}
                        >
                          <div className="font-semibold text-xs text-[#2D6A4F]">{n.title}</div>
                          <div className="text-xs text-gray-600 mt-1 line-clamp-2">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {/* User Profile / Auth Button */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#E2D9C8] hover:border-[#2D6A4F] transition text-sm"
                >
                  <div className="w-7 h-7 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center font-bold text-xs">
                    {user.full_name?.charAt(0) || "U"}
                  </div>
                  <div className="text-left hidden md:block">
                    <div className="font-semibold text-xs text-gray-800 truncate max-w-[120px]">{user.full_name}</div>
                    <div className="text-[10px] text-gray-500 capitalize">{user.role?.replace("_", " ")}</div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>

                {userMenuOpen && (
                  <div 
                    className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-[#E2D9C8] py-2 z-50 animate-fade-in"
                    onMouseLeave={() => setUserMenuOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-gray-100">
                      <div className="font-semibold text-sm text-gray-800">{user.full_name}</div>
                      <div className="text-xs text-gray-500">{user.email || user.phone}</div>
                      <div className="inline-block mt-1 text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[#2D6A4F]/10 text-[#2D6A4F]">
                        {user.role?.replace("_", " ")}
                      </div>
                    </div>

                    <Link
                      to="/my-reports"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-[#FAF3E0] transition"
                    >
                      <FileText className="w-4 h-4 text-[#2D6A4F]" />
                      <span>{t("navMyReports")}</span>
                    </Link>

                    {isStaff && (
                      <Link
                        to="/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-[#FAF3E0] transition"
                      >
                        <BarChart3 className="w-4 h-4 text-[#2D6A4F]" />
                        <span>{t("navDashboard")}</span>
                      </Link>
                    )}

                    <div className="border-t border-gray-100 my-1"></div>

                    <button
                      onClick={() => {
                        logout();
                        setUserMenuOpen(false);
                      }}
                      className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{t("navLogout")}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={onOpenAuthModal}
                className="btn-primary py-2 px-4 text-sm"
              >
                <User className="w-4 h-4" />
                <span>{t("navLogin")}</span>
              </button>
            )}

            {/* Hamburger Menu Toggle (Tablet: visible when desktop nav collapses at < 1024px) */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-gray-700 hover:text-[#2D6A4F] hover:bg-[#FAF3E0] rounded-lg transition-colors lg:hidden focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/20"
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6 text-[#1B4332]" /> : <Menu className="w-6 h-6 text-[#1B4332]" />}
            </button>

          </div>

          {/* Mobile Hamburger Button (< 640px) */}
          <div className="flex items-center gap-2 sm:hidden">
            <button
              onClick={() => setLangMenuOpen(!langMenuOpen)}
              className="btn-subtle text-xs px-2 py-1"
            >
              {currentLang.toUpperCase()}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-gray-700 hover:text-[#2D6A4F] hover:bg-[#FAF3E0] rounded-lg transition-colors"
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6 text-[#1B4332]" /> : <Menu className="w-6 h-6 text-[#1B4332]" />}
            </button>
          </div>

        </div>

        {/* Responsive Navigation Drawer (visible when menu opened at < 1024px) */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E2D9C8] py-4 space-y-2 animate-fade-in">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-lg text-base font-medium ${
                  isActive(link.to)
                    ? "bg-[#2D6A4F] text-white"
                    : "text-gray-700 hover:bg-[#FAF3E0]"
                }`}
              >
                {link.label}
              </Link>
            ))}

            <div className="pt-3 border-t border-gray-200">
              {user ? (
                <div className="space-y-2">
                  <div className="px-4 py-2 text-xs text-gray-500">
                    Logged in as <strong className="text-gray-800">{user.full_name}</strong> ({user.role})
                  </div>
                  <Link
                    to="/my-reports"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-[#FAF3E0]"
                  >
                    {t("navMyReports")}
                  </Link>
                  <button
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600"
                  >
                    {t("navLogout")}
                  </button>
                </div>
              ) : (
                <div className="sm:hidden">
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAuthModal();
                    }}
                    className="btn-primary w-full py-2.5 text-center flex items-center justify-center gap-2"
                  >
                    <User className="w-4 h-4" />
                    <span>{t("navLogin")}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </header>
  );
}
