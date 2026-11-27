import React, { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "./i18n/LanguageContext";
import { AuthProvider } from "./context/AuthContext";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import AuthModal from "./components/AuthModal";

import HomePage from "./pages/HomePage";
import ReportPage from "./pages/ReportPage";
import TrackPage from "./pages/TrackPage";
import ReportDetailPage from "./pages/ReportDetailPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import MyReportsPage from "./pages/MyReportsPage";
import PreventionPage from "./pages/PreventionPage";
import AboutPage from "./pages/AboutPage";

export default function App() {
  const [authModalOpen, setAuthModalOpen] = useState(false);

  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="flex flex-col min-h-screen w-full overflow-x-hidden bg-[#FAF3E0] text-[#1F2937]">
            {/* Top Navigation */}
            <Navbar onOpenAuthModal={() => setAuthModalOpen(true)} />

            {/* Main Page Body */}
            <main className="flex-1 w-full overflow-x-hidden">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/report" element={<ReportPage />} />
                <Route path="/track" element={<TrackPage />} />
                <Route path="/report/:id" element={<ReportDetailPage />} />
                <Route
                  path="/dashboard"
                  element={<AdminDashboardPage onOpenAuthModal={() => setAuthModalOpen(true)} />}
                />
                <Route
                  path="/my-reports"
                  element={<MyReportsPage onOpenAuthModal={() => setAuthModalOpen(true)} />}
                />
                <Route path="/prevention" element={<PreventionPage />} />
                <Route path="/about" element={<AboutPage />} />
              </Routes>
            </main>

            {/* Civic Footer */}
            <Footer />

            {/* Authentication Modal */}
            <AuthModal
              isOpen={authModalOpen}
              onClose={() => setAuthModalOpen(false)}
            />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
