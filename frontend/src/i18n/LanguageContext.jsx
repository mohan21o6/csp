import React, { createContext, useContext, useState, useEffect } from "react";
import { en } from "./translations/en";
import { te } from "./translations/te";
import { hi } from "./translations/hi";

const translations = { en, te, hi };

export const SUPPORTED_LANGUAGES = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు" },
  { code: "hi", name: "Hindi", nativeName: "हिंदी" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ் (Fallback)" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ (Fallback)" },
  { code: "mr", name: "Marathi", nativeName: "मराठी (Fallback)" },
];

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [currentLang, setCurrentLang] = useState(() => {
    return localStorage.getItem("stagnisafe_language") || "en";
  });

  const changeLanguage = (langCode) => {
    setCurrentLang(langCode);
    localStorage.setItem("stagnisafe_language", langCode);
  };

  const t = (key) => {
    const langDict = translations[currentLang] || translations["en"];
    return langDict[key] || translations["en"][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ currentLang, setLanguage: changeLanguage, t, supportedLanguages: SUPPORTED_LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
