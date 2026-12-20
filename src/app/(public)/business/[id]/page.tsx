import { Metadata } from "next";
import Link from "next/link";
import { LatLngExpression } from "leaflet";
import { SearchX } from "lucide-react";
import { BusinessDetailsResponse } from "@/types";
import BusinessDetails from "./business-details";
import { getRestaurant } from "@/app/actions/businessesAction";
import { Button } from "@/components/ui/button";
import { israelToday } from "@/lib/kosher";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  try {
    const business = await getRestaurant(id);
    const kosher = business.kosher_types?.map((k) => k.name).filter(Boolean).join(", ");
    return {
      title: `${business.business_name} | isKosher`,
      description:
        business.business_details ||
        [business.business_type, business.location?.city, kosher && `כשרות ${kosher}`].filter(Boolean).join(" · "),
    };
  } catch {
    return { title: "isKosher" };
  }
}

export default async function RestaurantPage({ params }: PageProps) {
  const { id } = await params;
  let business: BusinessDetailsResponse;
  let coordinates: LatLngExpression;

  try {
    business = await getRestaurant(id);
    coordinates = { lat: business.location.latitude, lng: business.location.longitude };
  } catch (error) {
    console.error("Error fetching data:", error);
    return (
      <div className="container flex flex-col items-center py-20 text-center md:py-28">
        <span className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-sunken text-ink-3">
          <SearchX className="h-7 w-7" aria-hidden />
        </span>
        <h1 className="font-display text-3xl font-semibold text-ink">לא הצלחנו לטעון את המקום</h1>
        <p className="mt-2 max-w-md text-ink-2">
          ייתכן שהקישור שגוי, שהמקום הוסר, או שיש תקלה זמנית בחיבור. נסו שוב בעוד רגע.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">לכל המקומות</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/business/${id}`}>נסו שוב</Link>
          </Button>
        </div>
      </div>
    );
  }

  return <BusinessDetails business={business} coordinates={coordinates} today={israelToday()} />;
}
