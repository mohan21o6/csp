import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Helper to create colored SVG pin icons for Leaflet
function createPinIcon(color = "#2D6A4F", isDraggable = false) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 42" width="32" height="42">
      <path d="M16 0C7.163 0 0 7.163 0 16c0 10.5 16 26 16 26s16-15.5 16-26c0-8.837-7.163-16-16-16z" fill="${color}" stroke="#FFFFFF" stroke-width="2"/>
      <circle cx="16" cy="15" r="6" fill="#FFFFFF"/>
      <circle cx="16" cy="15" r="3" fill="${color}"/>
    </svg>
  `;
  return L.divIcon({
    html: svg,
    className: "custom-map-pin",
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -38]
  });
}

const STATUS_PIN_COLORS = {
  "submitted": "#D97706",
  "under review": "#2563EB",
  "verified": "#2563EB",
  "assigned": "#4F46E5",
  "in progress": "#4F46E5",
  "resolved": "#2D6A4F",
  "rejected": "#DC2626",
  "duplicate": "#6B7280"
};

export default function ReportMap({
  reports = [],
  hotspots = [],
  selectedLocation = null,
  onLocationSelect = null,
  interactivePin = false,
  height = "480px",
  center = [16.54658, 81.48541], // Default: Pedda Amiram / Andhra Pradesh
  zoom = 12,
  onMarkerClick = null
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const hotspotsLayerRef = useRef(null);
  const draggableMarkerRef = useRef(null);

  const [showHotspots, setShowHotspots] = useState(hotspots.length > 0);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return; // Already initialized

    const initialLat = selectedLocation?.lat || center[0];
    const initialLng = selectedLocation?.lng || center[1];

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: zoom,
      scrollWheelZoom: true
    });

    // Clean OpenStreetMap tiles
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    hotspotsLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Handle map click in interactive mode
    if (interactivePin && onLocationSelect) {
      map.on("click", (e) => {
        const { lat, lng } = e.latlng;
        onLocationSelect(lat, lng);
      });
    }

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Draggable Marker for Location Picker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (interactivePin && selectedLocation?.lat && selectedLocation?.lng) {
      const pos = [selectedLocation.lat, selectedLocation.lng];

      if (draggableMarkerRef.current) {
        draggableMarkerRef.current.setLatLng(pos);
      } else {
        const icon = createPinIcon("#2D6A4F", true);
        const marker = L.marker(pos, {
          icon,
          draggable: true
        }).addTo(map);

        marker.on("dragend", (e) => {
          const latlng = e.target.getLatLng();
          if (onLocationSelect) {
            onLocationSelect(latlng.lat, latlng.lng);
          }
        });

        draggableMarkerRef.current = marker;
      }

      map.panTo(pos);
    }
  }, [selectedLocation, interactivePin]);

  // Update Reports Markers on Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();

    if (reports && reports.length > 0) {
      const bounds = [];

      reports.forEach((rep) => {
        if (!rep.latitude || !rep.longitude) return;

        const color = STATUS_PIN_COLORS[(rep.status || "").toLowerCase()] || "#2D6A4F";
        const icon = createPinIcon(color);
        const pos = [rep.latitude, rep.longitude];
        bounds.push(pos);

        const marker = L.marker(pos, { icon });

        // Build popup content
        const popupContent = `
          <div style="font-family: 'Inter', sans-serif; padding: 4px; min-width: 200px; max-width: 260px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
              <span style="font-weight: 700; font-size: 11px; background: #2D6A4F; color: white; padding: 2px 6px; border-radius: 4px;">
                ${rep.report_id}
              </span>
              <span style="font-weight: 600; font-size: 11px; color: ${color};">
                ${rep.status}
              </span>
            </div>
            <div style="font-weight: 700; font-size: 13px; color: #1F2937; margin-bottom: 4px;">
              ${rep.issue_category}
            </div>
            <div style="font-size: 12px; color: #4B5563; margin-bottom: 6px; line-height: 1.3;">
              📍 ${rep.locality}, ${rep.ward}
            </div>
            <div style="font-size: 11px; color: #6B7280; margin-bottom: 8px;">
              Priority: <strong>${rep.priority}</strong>
            </div>
            <a href="/report/${rep.report_id}" style="display: block; text-align: center; background: #2D6A4F; color: white; text-decoration: none; font-size: 11px; font-weight: 600; padding: 6px 10px; border-radius: 6px;">
              View Details & Timeline &rarr;
            </a>
          </div>
        `;

        marker.bindPopup(popupContent);

        if (onMarkerClick) {
          marker.on("click", () => onMarkerClick(rep));
        }

        marker.addTo(markersLayer);
      });

      if (bounds.length > 0 && !selectedLocation) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
      }
    }
  }, [reports]);

  // Update Hotspots Layer on Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const hotspotsLayer = hotspotsLayerRef.current;
    if (!map || !hotspotsLayer) return;

    hotspotsLayer.clearLayers();

    if (showHotspots && hotspots && hotspots.length > 0) {
      hotspots.forEach((h) => {
        if (!h.latitude || !h.longitude) return;

        const color = h.risk_level === "Critical" ? "#DC2626" : (h.risk_level === "High" ? "#EA580C" : "#D97706");
        const radius = Math.max(h.total_incidents * 80, 200);

        const circle = L.circle([h.latitude, h.longitude], {
          color: color,
          fillColor: color,
          fillOpacity: 0.25,
          radius: radius,
          weight: 2
        });

        circle.bindPopup(`
          <div style="font-family: 'Inter', sans-serif; padding: 4px;">
            <div style="color: ${color}; font-weight: 800; font-size: 12px; text-transform: uppercase;">
              🔥 Hotspot: ${h.risk_level} Risk
            </div>
            <div style="font-weight: 700; font-size: 13px; color: #111827; margin: 4px 0;">
              ${h.locality}
            </div>
            <div style="font-size: 12px; color: #4B5563;">
              Ward: ${h.ward}
            </div>
            <div style="font-size: 11px; color: #374151; margin-top: 4px; font-weight: 600;">
              Total Incidents Logged: ${h.total_incidents}
            </div>
          </div>
        `);

        circle.addTo(hotspotsLayer);
      });
    }
  }, [hotspots, showHotspots]);

  return (
    <div className="relative w-full rounded-xl overflow-hidden shadow-sm border border-[#E2D9C8]">
      <div 
        ref={mapContainerRef} 
        style={{ width: "100%", height }} 
        className="z-10"
      />

      {/* Hotspots Toggle Button */}
      {hotspots && hotspots.length > 0 && (
        <div className="absolute top-3 right-3 z-20">
          <button
            type="button"
            onClick={() => setShowHotspots(!showHotspots)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold shadow-md transition flex items-center gap-1.5 ${
              showHotspots 
                ? "bg-red-600 text-white hover:bg-red-700" 
                : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-200"
            }`}
          >
            <span>🔥 {showHotspots ? "Hide Hotspots" : "Show Hotspots"}</span>
          </button>
        </div>
      )}
      
      {/* Map Legend Overlay */}
      <div className="absolute bottom-3 left-3 z-20 bg-white/95 backdrop-blur-sm border border-[#E2D9C8] rounded-lg p-2.5 shadow-md text-xs">
        <div className="font-bold text-[11px] text-gray-700 mb-1.5 uppercase tracking-wide">
          Status Legend
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-gray-600">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]"></span>
            <span>Pending</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]"></span>
            <span>Verified</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4F46E5]"></span>
            <span>In Progress</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2D6A4F]"></span>
            <span>Resolved</span>
          </div>
        </div>
      </div>
    </div>
  );
}
