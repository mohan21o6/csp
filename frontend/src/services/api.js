// Base API configuration with production fallback and robust sanitization
function resolveApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  let url = envUrl;
  if (!url || typeof url !== "string" || !url.trim()) {
    // If in production build, fall back to the live Render backend URL
    url = import.meta.env.PROD 
      ? "https://stagnisafe-backend.onrender.com/api" 
      : "http://localhost:8000/api";
  }
  // Trim whitespace and remove trailing slashes
  url = url.trim().replace(/\/+$/, "");
  // Ensure the URL always ends with /api
  if (!url.endsWith("/api")) {
    url += "/api";
  }
  return url;
}

export const API_BASE_URL = resolveApiBaseUrl();

function getAuthHeader() {
  const token = localStorage.getItem("stagnisafe_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(endpoint, options = {}) {
  const headers = {
    ...getAuthHeader(),
    ...(options.headers || {})
  };

  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    let errorDetail = "An unexpected error occurred.";
    try {
      const errorData = await response.json();
      errorDetail = errorData.detail || errorData.message || JSON.stringify(errorData);
    } catch {
      errorDetail = `Server error ${response.status}: ${response.statusText}`;
    }
    throw new Error(errorDetail);
  }

  // Handle CSV or Blob
  if (response.headers.get("content-type")?.includes("text/csv")) {
    return response.blob();
  }

  return response.json();
}

export const api = {
  // Utility: Resolves absolute image URLs (so /api/uploads/... maps to Render host in production)
  getImageUrl: (filePath) => {
    if (!filePath) return "";
    if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
      return filePath;
    }
    const cleanPath = filePath.startsWith("/") ? filePath : `/${filePath}`;
    const backendHost = API_BASE_URL.replace(/\/api\/?$/, "");
    return `${backendHost}${cleanPath}`;
  },
  // Auth
  login: (credentials) => request("/auth/login", { method: "POST", body: JSON.stringify(credentials) }),
  register: (userData) => request("/auth/register", { method: "POST", body: JSON.stringify(userData) }),
  getMe: () => request("/auth/me"),
  getDemoAccounts: () => request("/auth/demo-accounts"),

  // Reports
  listReports: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "All") {
        query.append(k, v);
      }
    });
    return request(`/reports?${query.toString()}`);
  },
  getReport: (reportId) => request(`/reports/${reportId}`),
  getMyReports: () => request("/reports/mine"),
  submitReport: (formData) => request("/reports", { method: "POST", body: formData }),
  suggestPriority: (params) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        query.append(k, v);
      }
    });
    return request(`/reports/suggest-priority?${query.toString()}`, { method: "POST" });
  },
  reopenReport: (reportId, data) => request(`/reports/${reportId}/reopen`, { method: "POST", body: JSON.stringify(data) }),

  // Admin Actions
  verifyReport: (reportId, data) => request(`/admin/reports/${reportId}/verify`, { method: "POST", body: JSON.stringify(data) }),
  assignReport: (reportId, data) => request(`/admin/reports/${reportId}/assign`, { method: "POST", body: JSON.stringify(data) }),
  updateStatus: (reportId, data) => request(`/admin/reports/${reportId}/status`, { method: "POST", body: JSON.stringify(data) }),
  resolveReport: (reportId, formData) => request(`/admin/reports/${reportId}/resolve`, { method: "POST", body: formData }),
  escalateReport: (reportId, data) => request(`/admin/reports/${reportId}/escalate`, { method: "POST", body: JSON.stringify(data) }),
  markDuplicate: (reportId, data) => request(`/admin/reports/${reportId}/duplicate`, { method: "POST", body: JSON.stringify(data) }),
  getAuditLogs: () => request("/admin/audit-logs"),
  getExportCsvUrl: () => `${API_BASE_URL}/admin/reports/export-csv`,

  // Statistics
  getStatsOverview: () => request("/statistics/overview"),
  getStatsByCategory: () => request("/statistics/by-category"),
  getStatsByWard: () => request("/statistics/by-ward"),
  getStatsByStatus: () => request("/statistics/by-status"),
  getStatsMonthly: () => request("/statistics/monthly"),
  getHotspots: () => request("/statistics/hotspots"),

  // Departments & Officers
  listDepartments: () => request("/departments"),
  createDepartment: (data) => request("/departments", { method: "POST", body: JSON.stringify(data) }),
  updateDepartment: (id, data) => request(`/departments/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  toggleDepartment: (id) => request(`/departments/${id}/toggle`, { method: "POST" }),
  listOfficers: () => request("/departments/officers"),

  // Notifications
  getNotifications: () => request("/notifications"),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: "PATCH" }),

  // Integrations
  listIntegrations: () => request("/integrations"),
  toggleIntegration: (id) => request(`/integrations/${id}/toggle`, { method: "POST" }),
  testSyncIntegration: (id) => request(`/integrations/${id}/test-sync`, { method: "POST" })
};

export default api;
