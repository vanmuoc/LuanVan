import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { createRoot } from 'react-dom/client';
import { EntityNewTabLink } from '../common/EntityNewTabLink';

const DEFAULT_CENTER = [10.0452, 105.7469]; // Cần Thơ

function parseGps(str) {
  if (!str) return null;
  const parts = String(str).split(',').map((s) => Number(s.trim()));
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return null;
  if (parts[0] < -90 || parts[0] > 90 || parts[1] < -180 || parts[1] > 180) return null;
  return [parts[0], parts[1]];
}

const pinIcon = L.divIcon({
  className: 'custom-kdl-pin',
  html: '<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#0d9488;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.35);"></div>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -26],
});

/** Bản đồ Leaflet hiển thị nhiều Marker KDL từ `dc_gps`, Popup bấm mở `<EntityNewTabLink />`. */
export function KdlClusterMapView({ pins = [], height = '380px' }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const rootsRef = useRef([]);

  // React 19 không cho unmount root đồng bộ trong lúc đang render/commit (StrictMode) -> hẹn microtask.
  const disposeRoots = (list) => {
    if (!list.length) return;
    queueMicrotask(() => list.forEach((root) => root.unmount()));
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;
    const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(DEFAULT_CENTER, 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    return () => {
      disposeRoots(rootsRef.current);
      rootsRef.current = [];
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return undefined;
    layer.clearLayers();
    disposeRoots(rootsRef.current);
    rootsRef.current = [];

    const points = pins
      .map((pin) => ({ ...pin, coords: parseGps(pin.dc_gps) }))
      .filter((pin) => pin.coords);
    for (const pin of points) {
      const el = document.createElement('div');
      const root = createRoot(el);
      rootsRef.current.push(root);
      root.render(
        <div className="space-y-1 min-w-[150px]">
          <EntityNewTabLink type="kdl" slug={pin.kdl_slug} label={pin.kdl_ten} className="text-sm font-bold" />
          <p className="text-xs text-slate-500">{[pin.xa_ten, pin.th_ten].filter(Boolean).join(', ')}</p>
        </div>
      );
      L.marker(pin.coords, { icon: pinIcon }).bindPopup(el).addTo(layer);
    }
    if (points.length > 1) map.fitBounds(points.map((pin) => pin.coords), { padding: [32, 32], maxZoom: 13 });
    else if (points.length === 1) map.setView(points[0].coords, 13);
    const timer = setTimeout(() => map.invalidateSize(), 80);
    return () => clearTimeout(timer);
  }, [pins]);

  return <div ref={containerRef} style={{ height }} className="w-full rounded-2xl overflow-hidden border border-slate-200 z-0" />;
}
