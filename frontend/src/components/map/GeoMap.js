import { MapContainer, TileLayer, Marker, Circle, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useEffect } from 'react';
import 'leaflet/dist/leaflet.css';

const markerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const userIcon = new L.DivIcon({
  className: '',
  html: `<div style="width:16px;height:16px;border-radius:50%;background:#0b7a75;border:3px solid #fff;box-shadow:0 0 0 6px rgba(11,122,117,.25)"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function ClickPicker({ onPick }) {
  useMapEvents({
    click(e) {
      onPick?.({ latitude: e.latlng.lat, longitude: e.latlng.lng });
    },
  });
  return null;
}

function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center?.lat != null && center?.lng != null) {
      map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
}

function radiusInMeters(value, unit) {
  const n = Number(value) || 0;
  if (unit === 'KM') return n * 1000;
  if (unit === 'CM') return n / 100;
  return n;
}

export default function GeoMap({
  center = { lat: 20.5937, lng: 78.9629 },
  zoom = 5,
  pickable = false,
  onPick,
  fence,
  userPosition,
  height = 420,
}) {
  const mapCenter = [
    fence?.latitude ?? userPosition?.latitude ?? center.lat,
    fence?.longitude ?? userPosition?.longitude ?? center.lng,
  ];

  const meters = fence ? radiusInMeters(fence.radiusValue, fence.radiusUnit) : 0;

  return (
    <div className="map-shell" style={{ height }}>
      <MapContainer center={mapCenter} zoom={fence || userPosition ? 15 : zoom} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter
          center={{
            lat: fence?.latitude ?? userPosition?.latitude ?? center.lat,
            lng: fence?.longitude ?? userPosition?.longitude ?? center.lng,
          }}
        />
        {pickable && <ClickPicker onPick={onPick} />}
        {fence?.latitude != null && (
          <>
            <Marker position={[fence.latitude, fence.longitude]} icon={markerIcon} />
            {meters > 0 && (
              <Circle
                center={[fence.latitude, fence.longitude]}
                radius={meters}
                pathOptions={{ color: '#0b7a75', fillColor: '#0b7a75', fillOpacity: 0.18 }}
              />
            )}
          </>
        )}
        {userPosition?.latitude != null && (
          <Marker
            position={[userPosition.latitude, userPosition.longitude]}
            icon={userIcon}
          />
        )}
      </MapContainer>
    </div>
  );
}
