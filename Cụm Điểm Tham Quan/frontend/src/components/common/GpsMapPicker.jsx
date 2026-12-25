import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Crosshair, MapPin } from 'lucide-react';

const DEFAULT_VN_CENTER = [10.0452, 105.7469]; // Cần Thơ

function parseGpsString(str) {
  if (!str) return null;
  const parts = String(str).split(',').map((s) => Number(s.trim()));
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return null;
  if (parts[0] < -90 || parts[0] > 90 || parts[1] < -180 || parts[1] > 180) return null;
  return [parts[0], parts[1]];
}

const pinIcon = L.divIcon({
  className: 'custom-gps-pin',
  html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;background:#f97316;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.35);"></div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

export function GpsMapPicker({ value, onChange, fallbackGps, label = 'Vị trí GPS trên bản đồ (Leaflet / OpenStreetMap)' }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;
    const initial = parseGpsString(value) || parseGpsString(fallbackGps) || DEFAULT_VN_CENTER;
    const map = L.map(containerRef.current, { center: initial, zoom: 14 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker(initial, { draggable: true, icon: pinIcon }).addTo(map);
    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onChangeRef.current?.(`${pos.lat.toFixed(6)},${pos.lng.toFixed(6)}`);
    });
    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      onChangeRef.current?.(`${e.latlng.lat.toFixed(6)},${e.latlng.lng.toFixed(6)}`);
    });

    mapRef.current = map;
    markerRef.current = marker;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const coords = parseGpsString(value);
    if (coords && mapRef.current && markerRef.current) {
      markerRef.current.setLatLng(coords);
      mapRef.current.panTo(coords);
    }
  }, [value]);

  const handleMoveToFallback = () => {
    const fb = parseGpsString(fallbackGps);
    if (fb && mapRef.current && markerRef.current) {
      markerRef.current.setLatLng(fb);
      mapRef.current.setView(fb, 14);
      onChange?.(`${fb[0].toFixed(6)},${fb[1].toFixed(6)}`);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const lat = pos.coords.latitude.toFixed(6);
      const lng = pos.coords.longitude.toFixed(6);
      onChange?.(`${lat},${lng}`);
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-accent-500" />
          <span>{label}</span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {fallbackGps && (
            <button
              type="button"
              onClick={handleMoveToFallback}
              className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 transition"
            >
              Đưa ghim về Xã/Phường đã chọn
            </button>
          )}
          <button
            type="button"
            onClick={handleLocateMe}
            className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
          >
            <Crosshair className="w-3.5 h-3.5" />
            Vị trí hiện tại
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full h-64 sm:h-72 rounded-2xl border border-slate-300 overflow-hidden z-0"
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder="Ví dụ: 10.008200,105.716300 (Chấm trực tiếp lên bản đồ hoặc kéo ghim cam)"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
        />
      </div>
    </div>
  );
}
