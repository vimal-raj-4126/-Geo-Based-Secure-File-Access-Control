import { useCallback, useEffect, useRef, useState } from 'react';

function approxDistanceMeters(a, b) {
  if (!a || !b) return Infinity;
  const dLat = (b.latitude - a.latitude) * 111320;
  const dLng =
    (b.longitude - a.longitude) * 111320 * Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}

export function useGeolocation(watch = true, { auto = true, minMoveMeters = 12 } = {}) {
  const [position, setPosition] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(auto || watch);
  const lastRef = useRef(null);

  const applyPosition = useCallback(
    (coords, force = false) => {
      const next = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
      };
      if (!force && lastRef.current && approxDistanceMeters(lastRef.current, next) < minMoveMeters) {
        return;
      }
      lastRef.current = next;
      setPosition(next);
      setError(null);
      setLoading(false);
    },
    [minMoveMeters]
  );

  const request = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      setLoading(false);
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => applyPosition(pos.coords, true),
      (err) => {
        setError(err.message || 'Unable to retrieve location');
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );
  }, [applyPosition]);

  useEffect(() => {
    if (!auto && !watch) {
      setLoading(false);
      return undefined;
    }
    if (auto) request();
    if (!watch || !navigator.geolocation) return undefined;
    const id = navigator.geolocation.watchPosition(
      (pos) => applyPosition(pos.coords),
      (err) => setError(err.message || 'Unable to track location'),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [watch, auto, request, applyPosition]);

  return { position, error, loading, refresh: request };
}

export function formatDistance(meters) {
  if (meters == null) return '—';
  if (meters < 1) return `${Math.round(meters * 100)} cm`;
  if (meters < 1000) return `${meters.toFixed(1)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}
