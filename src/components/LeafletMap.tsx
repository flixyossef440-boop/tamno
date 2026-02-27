import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface MapProject {
  id: string;
  title: string;
  location: string;
  budget: number | null;
  coords: [number, number];
}

interface LeafletMapProps {
  projects: MapProject[];
}

const LeafletMap = ({ projects }: LeafletMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current).setView([30.0444, 31.2357], 7);
    mapInstanceRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "",
    }).addTo(map);

    projects.forEach((p) => {
      const marker = L.marker(p.coords).addTo(map);
      marker.bindPopup(`
        <div style="text-align: right; direction: rtl; padding: 4px;">
          <p style="font-weight: bold; font-size: 14px; margin: 0;">${p.title}</p>
          <p style="font-size: 12px; color: #666; margin: 4px 0 0;">${p.location}</p>
          ${p.budget ? `<p style="font-size: 12px; font-weight: bold; color: #F5AC2A; margin: 4px 0 0;">${p.budget.toLocaleString()} ج.م</p>` : ""}
          <a href="/project/${p.id}" style="font-size: 12px; color: #F5AC2A; margin-top: 4px; display: block;">عرض التفاصيل →</a>
        </div>
      `);
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [projects]);

  return <div ref={mapRef} style={{ height: "100%", width: "100%" }} />;
};

export default LeafletMap;
