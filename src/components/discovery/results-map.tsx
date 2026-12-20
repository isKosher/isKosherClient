"use client";
import { useEffect, useMemo } from "react";
import Link from "next/link";
import L from "leaflet";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { BusinessPreview } from "@/types";
import type { SearchLocation } from "./location-panel";
import { hasRealCoordinates } from "@/lib/kosher";

const pinIcon = (active: boolean) =>
  L.divIcon({
    className: "",
    html: `<div class="ik-pin${active ? " ik-pin--active" : ""}"><span></span></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -30],
  });

const userIcon = L.divIcon({
  className: "",
  html: `<div class="ik-pin ik-pin--user"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

/**
 * Fits the map to the results. Re-runs when the container becomes visible
 * (mobile list/map toggle) because Leaflet cannot measure a hidden map.
 */
function FitToResults({
  points,
  center,
  visible,
}: {
  points: [number, number][];
  center: [number, number];
  visible: boolean;
}) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join("|");
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      map.invalidateSize();
      if (points.length === 0) {
        map.setView(center, 13);
        return;
      }
      map.fitBounds(L.latLngBounds([...points, center]), { padding: [36, 36], maxZoom: 15 });
    }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, center[0], center[1], visible]);
  return null;
}

export default function ResultsMap({
  results,
  center,
  radiusKm,
  activeId,
  onActiveChange,
  visible = true,
}: {
  results: BusinessPreview[];
  center: SearchLocation;
  radiusKm: number;
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
  visible?: boolean;
}) {
  const centerTuple: [number, number] = [center.latitude, center.longitude];
  const located = useMemo(
    () =>
      // Skip missing / 0,0 coordinates (stored when geocoding failed) so the map doesn't zoom out to the world.
      results.filter((r) => hasRealCoordinates(r.location?.latitude, r.location?.longitude)) as (BusinessPreview & { location: { latitude: number; longitude: number } })[],
    [results]
  );
  const points = located.map((r) => [r.location.latitude, r.location.longitude] as [number, number]);

  return (
    <MapContainer
      center={centerTuple}
      zoom={13}
      scrollWheelZoom
      className="h-full w-full"
      attributionControl
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <FitToResults points={points} center={centerTuple} visible={visible} />
      <Circle
        center={centerTuple}
        radius={radiusKm * 1000}
        pathOptions={{ color: "#1B2A4A", weight: 1, opacity: 0.35, fillColor: "#1B2A4A", fillOpacity: 0.04 }}
      />
      <Marker position={centerTuple} icon={userIcon} interactive={false} keyboard={false} />
      {located.map((r) => (
        <Marker
          key={r.business_id}
          position={[r.location.latitude, r.location.longitude]}
          icon={pinIcon(activeId === r.business_id)}
          zIndexOffset={activeId === r.business_id ? 1000 : 0}
          title={r.business_name}
          eventHandlers={{
            mouseover: () => onActiveChange(r.business_id),
            mouseout: () => onActiveChange(null),
            click: () => onActiveChange(r.business_id),
          }}
        >
          <Popup>
            <div className="min-w-[11rem] font-sans">
              <Link
                href={`/business/${r.business_id}`}
                className="font-display text-base font-semibold text-ink hover:text-primary"
              >
                {r.business_name}
              </Link>
              <div className="mt-0.5 text-xs text-ink-3">
                {r.business_type}
                {r.kosher_types?.[0]?.name ? ` · כשרות ${r.kosher_types[0].name}` : ""}
              </div>
              {r.travel_info?.walking_duration && (
                <div className="mt-1 text-xs text-ink-2">
                  {[r.travel_info.walking_distance, `${r.travel_info.walking_duration} הליכה`].filter(Boolean).join(" · ")}
                </div>
              )}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
