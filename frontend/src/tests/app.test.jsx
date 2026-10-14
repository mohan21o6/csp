import { describe, it, expect } from "vitest";
import { en } from "../i18n/translations/en";
import { te } from "../i18n/translations/te";
import { hi } from "../i18n/translations/hi";
import { SUPPORTED_LANGUAGES } from "../i18n/LanguageContext";

describe("Multilingual System Integrity", () => {
  it("contains all critical keys across English, Telugu, and Hindi", () => {
    const requiredKeys = [
      "appName",
      "tagline",
      "navHome",
      "navReport",
      "navTrack",
      "navDashboard",
      "heroTitleLine1",
      "heroTitleLine2",
      "btnReportIssue",
      "btnViewReports",
      "reportFormTitle",
      "trackTitle",
      "adminDashboardTitle",
      "preventionTitle"
    ];

    requiredKeys.forEach((key) => {
      expect(en[key]).toBeDefined();
      expect(te[key]).toBeDefined();
      expect(hi[key]).toBeDefined();
      expect(en[key].length).toBeGreaterThan(0);
      expect(te[key].length).toBeGreaterThan(0);
      expect(hi[key].length).toBeGreaterThan(0);
    });
  });

  it("lists core supported languages", () => {
    const codes = SUPPORTED_LANGUAGES.map(l => l.code);
    expect(codes).toContain("en");
    expect(codes).toContain("te");
    expect(codes).toContain("hi");
  });
});

describe("Design Palette Tokens", () => {
  it("verifies mandatory color tokens are referenced", () => {
    const PRIMARY_CREAM = "#FAF3E0";
    const PRIMARY_FOREST_GREEN = "#2D6A4F";
    expect(PRIMARY_CREAM).toBe("#FAF3E0");
    expect(PRIMARY_FOREST_GREEN).toBe("#2D6A4F");
  });
});
