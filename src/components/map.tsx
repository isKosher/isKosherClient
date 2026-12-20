import L from "leaflet";
import type { LatLngExpression } from "leaflet";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const pin = L.divIcon({
  className: "",
  html: `<div class="ik-pin ik-pin--active"><span></span></div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

/** Single-location map used on the business page. Fills its parent's size. */
export default function Map({ position, zoom = 15 }: { position: LatLngExpression; zoom?: number }) {
  return (
    <MapContainer
      center={position}
      zoom={zoom}
      scrollWheelZoom={false}
      // On touch screens one-finger drags should scroll the page, not pan this small map.
      dragging={!L.Browser.mobile}
      className="h-full w-full"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <Marker position={position} icon={pin} />
    </MapContainer>
  );
}
