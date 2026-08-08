import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const HUBS = [
  { id: 'nyc', name: 'New York', lat: 40.7128, lng: -74.006 },
  { id: 'lon', name: 'London', lat: 51.5074, lng: -0.1278 },
  { id: 'dxb', name: 'Dubai', lat: 25.2048, lng: 55.2708 },
  { id: 'bom', name: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { id: 'sin', name: 'Singapore', lat: 1.3521, lng: 103.8198 },
  { id: 'tyo', name: 'Tokyo', lat: 35.6762, lng: 139.6503 },
  { id: 'syd', name: 'Sydney', lat: -33.8688, lng: 151.2093 },
  { id: 'sao', name: 'São Paulo', lat: -23.5505, lng: -46.6333 },
];

const ROUTES = [
  ['nyc', 'lon'],
  ['lon', 'dxb'],
  ['dxb', 'bom'],
  ['bom', 'sin'],
  ['sin', 'tyo'],
  ['tyo', 'syd'],
  ['nyc', 'sao'],
  ['lon', 'bom'],
  ['sao', 'dxb'],
];

function hubById(id) {
  return HUBS.find((h) => h.id === id);
}

/** Build a gently curved path between two lat/lng points. */
function curvedPath([lat1, lng1], [lat2, lng2], segments = 28) {
  const points = [];
  const midLat = (lat1 + lat2) / 2;
  const midLng = (lng1 + lng2) / 2;
  const dx = lng2 - lng1;
  const dy = lat2 - lat1;
  const dist = Math.hypot(dx, dy) || 1;
  const bulge = Math.min(18, dist * 0.22);
  const nx = -dy / dist;
  const ny = dx / dist;
  const ctrlLat = midLat + nx * bulge;
  const ctrlLng = midLng + ny * bulge;

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const u = 1 - t;
    const lat = u * u * lat1 + 2 * u * t * ctrlLat + t * t * lat2;
    const lng = u * u * lng1 + 2 * u * t * ctrlLng + t * t * lng2;
    points.push([lat, lng]);
  }
  return points;
}

function pulseIcon(active = false) {
  return L.divIcon({
    className: 'world-hub-icon',
    html: `<span class="world-hub-pulse ${active ? 'is-active' : ''}"><span class="world-hub-core"></span></span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function MapEffects({ tour = true }) {
  const map = useMap();
  const [tourIndex, setTourIndex] = useState(0);

  useEffect(() => {
    const resize = () => map.invalidateSize();
    const t = setTimeout(resize, 120);
    const onWin = () => resize();
    window.addEventListener('resize', onWin);
    const pulse = setInterval(resize, 2000);
    return () => {
      clearTimeout(t);
      clearInterval(pulse);
      window.removeEventListener('resize', onWin);
    };
  }, [map]);

  useEffect(() => {
    if (!tour) return undefined;
    const timer = setInterval(() => {
      setTourIndex((i) => (i + 1) % HUBS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [tour]);

  useEffect(() => {
    if (!tour) return;
    const hub = HUBS[tourIndex % HUBS.length];
    map.flyTo([hub.lat, hub.lng], 3.15, { duration: 1.7, easeLinearity: 0.22 });
  }, [map, tour, tourIndex]);

  return null;
}

export default function WorldMapScene({ className = '', dense = false, interactive = false }) {
  const paths = useMemo(
    () =>
      ROUTES.map(([from, to], index) => {
        const a = hubById(from);
        const b = hubById(to);
        return {
          id: `${from}-${to}`,
          index,
          positions: curvedPath([a.lat, a.lng], [b.lat, b.lng]),
        };
      }),
    []
  );

  const [activeRoute, setActiveRoute] = useState(0);
  const [activeHub, setActiveHub] = useState(0);

  useEffect(() => {
    const routeTimer = setInterval(() => {
      setActiveRoute((i) => (i + 1) % Math.max(paths.length, 1));
    }, 2200);
    const hubTimer = setInterval(() => {
      setActiveHub((i) => (i + 1) % HUBS.length);
    }, 2100);
    return () => {
      clearInterval(routeTimer);
      clearInterval(hubTimer);
    };
  }, [paths.length]);

  return (
    <div
      className={`world-map-scene world-map-real ${dense ? 'is-dense' : ''} ${className}`}
      aria-hidden={!interactive}
    >
      <div className="world-map-overlay-ui">
        <div>
          <div className="world-map-chip">Live world mesh</div>
          <div className="world-map-caption">Real geo tiles · animated access corridors</div>
        </div>
        <div className="world-map-chip soft">{HUBS[activeHub]?.name}</div>
      </div>

      <div className="world-map-glow" />
      <div className="world-map-scan" />
      <div className="world-map-vignette" />

      <MapContainer
        className="world-map-leaflet"
        center={[20, 20]}
        zoom={dense ? 1.65 : 2}
        minZoom={1.4}
        maxZoom={6}
        zoomControl={interactive}
        attributionControl={false}
        scrollWheelZoom={interactive}
        dragging={interactive}
        doubleClickZoom={interactive}
        boxZoom={interactive}
        keyboard={interactive}
        worldCopyJump
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          subdomains="abcd"
          attribution='&copy; OpenStreetMap &copy; CARTO'
        />
        <MapEffects tour={!interactive} />

        {paths.map((path, i) => (
          <Polyline
            key={path.id}
            positions={path.positions}
            pathOptions={{
              color: i === activeRoute ? '#7ef0df' : 'rgba(94, 196, 184, 0.45)',
              weight: i === activeRoute ? 3.2 : 1.6,
              opacity: i === activeRoute ? 0.95 : 0.55,
              dashArray: i === activeRoute ? '2 10' : '1 12',
              className: i === activeRoute ? 'world-route-active' : 'world-route-idle',
              lineCap: 'round',
              lineJoin: 'round',
            }}
          />
        ))}

        {HUBS.map((hub, i) => (
          <Marker
            key={hub.id}
            position={[hub.lat, hub.lng]}
            icon={pulseIcon(i === activeHub)}
          />
        ))}
      </MapContainer>
    </div>
  );
}
