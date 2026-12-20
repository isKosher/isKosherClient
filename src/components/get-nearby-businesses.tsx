"use client";
import React, { useState, useEffect } from "react";
import { getNearbyBusinesses } from "@/app/actions/businessesAction";
import { LatLngExpression } from "leaflet";
import { BusinessPreview } from "@/types";
import { PAGE_NEARBY_BUSINESS, RADIUS_NEARBY_BUSINESS, SIZE_NEARBY_BUSINESS } from "@/lib/constants";
import RestaurantCard, { RestaurantCardSkeleton } from "@/components/restaurantCard";

type NearbyBusinessesProps = {
  coordinates: LatLngExpression;
  /** The current business — excluded from the list. */
  excludeId?: string;
};

const NearbyBusinesses: React.FC<NearbyBusinessesProps> = ({ coordinates, excludeId }) => {
  const [businesses, setBusinesses] = useState<BusinessPreview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const lat = Array.isArray(coordinates) ? coordinates[0] : (coordinates as { lat: number }).lat;
  const lng = Array.isArray(coordinates) ? coordinates[1] : (coordinates as { lng: number }).lng;

  useEffect(() => {
    let cancelled = false;
    const fetchNearbyBusinesses = async () => {
      try {
        setIsLoading(true);
        if (!lat || !lng || lat === 0 || lng === 0) {
          setBusinesses([]);
          return;
        }
        const response = await getNearbyBusinesses(
          lat,
          lng,
          RADIUS_NEARBY_BUSINESS,
          PAGE_NEARBY_BUSINESS,
          SIZE_NEARBY_BUSINESS
        );
        if (cancelled) return;
        // The closest result is normally the business itself.
        const others = excludeId
          ? response.content.filter((b) => b.business_id !== excludeId)
          : response.content.slice(1);
        setBusinesses(others.slice(0, SIZE_NEARBY_BUSINESS - 1));
      } catch (error) {
        console.error("Error fetching nearby businesses:", error);
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchNearbyBusinesses();
    return () => {
      cancelled = true;
    };
  }, [lat, lng, excludeId]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2" role="status" aria-busy="true" aria-label="טוען מקומות קרובים">
        {[0, 1, 2, 3].map((i) => (
          <RestaurantCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (failed) {
    return <p className="text-sm text-ink-3">לא הצלחנו לטעון מקומות קרובים כרגע.</p>;
  }

  if (businesses.length === 0) {
    return <p className="text-sm text-ink-3">לא מצאנו מקומות כשרים נוספים במרחק {RADIUS_NEARBY_BUSINESS} ק״מ.</p>;
  }

  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {businesses.map((business) => (
        <li key={business.business_id}>
          <RestaurantCard restaurant={business} />
        </li>
      ))}
    </ul>
  );
};

export default NearbyBusinesses;
