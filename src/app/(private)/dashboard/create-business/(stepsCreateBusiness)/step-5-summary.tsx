"use client";

import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { FoodTypeTag } from "@/components/kosher/food-type-tag";
import { Building2, Check, Info, MapPin, ScrollText, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { FormData } from "@/lib/schemaCreateBusiness";

function SummarySection({ id, title, icon: Icon, children }: { id: string; title: string; icon: LucideIcon; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="mb-1 flex items-center gap-2 font-display text-lg font-semibold text-ink">
        <Icon className="h-4 w-4 text-primary" aria-hidden />
        {title}
      </h3>
      <dl className="divide-y divide-line border-b border-line">{children}</dl>
    </section>
  );
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
      <dt className="text-sm text-ink-3">{label}</dt>
      <dd className="min-w-0 break-words text-sm text-ink">{children}</dd>
    </div>
  );
}

function Missing({ children = "לא צוין" }: { children?: ReactNode }) {
  return <span className="text-ink-3">{children}</span>;
}

//TODO: show like of certifcate
export function Step5Summary() {
  const { watch } = useFormContext<FormData>();
  const formData = watch();

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h2 className="font-display text-xl font-semibold text-ink md:text-2xl">סיכום פרטי העסק</h2>
        <p className="flex items-start gap-1.5 text-sm text-ink-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          אנא בדוק את כל הפרטים לפני השליחה. אפשר לחזור לכל שלב קודם כדי לתקן.
        </p>
      </header>

      {/* Business details */}
      <SummarySection id="summary-business" title="פרטי העסק" icon={Building2}>
        <SummaryRow label="שם העסק">
          {formData.business_name ? <span className="font-medium">{formData.business_name}</span> : <Missing />}
        </SummaryRow>
        <SummaryRow label="טלפון">
          {formData.business_phone ? (
            <span dir="ltr" className="ltr-nums">
              {formData.business_phone}
            </span>
          ) : (
            <Missing />
          )}
        </SummaryRow>
        <SummaryRow label="תיאור">
          {formData.business_details ? (
            <span className="whitespace-pre-line leading-relaxed text-ink-2">{formData.business_details}</span>
          ) : (
            <Missing />
          )}
        </SummaryRow>
      </SummarySection>

      {/* Location */}
      <SummarySection id="summary-location" title="מיקום" icon={MapPin}>
        <SummaryRow label="כתובת">
          {formData.location.address} {formData.location.street_number}, {formData.location.city}
        </SummaryRow>
        {formData.location.region && <SummaryRow label="אזור">{formData.location.region}</SummaryRow>}
        {formData.location.location_details && (
          <SummaryRow label="פרטים נוספים">
            <span className="text-ink-2">{formData.location.location_details}</span>
          </SummaryRow>
        )}
      </SummarySection>

      {/* Food and kashrut */}
      <SummarySection id="summary-food" title="אוכל וכשרות" icon={UtensilsCrossed}>
        <SummaryRow label="סוג העסק">
          {formData.business_type.name ? <Badge variant="secondary">{formData.business_type.name}</Badge> : <Missing />}
        </SummaryRow>
        <SummaryRow label="סוגי כשרות">
          {formData.kosher_types.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {formData.kosher_types.map((type) => (
                <Badge key={type.id} variant="accent">
                  {type.name}
                </Badge>
              ))}
            </div>
          ) : (
            <Missing />
          )}
        </SummaryRow>
        <SummaryRow label="סוגי אוכל">
          {formData.food_types.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {formData.food_types.map((type) => (
                <FoodTypeTag key={type.id} type={type.name} />
              ))}
            </div>
          ) : (
            <Missing />
          )}
        </SummaryRow>
        <SummaryRow label="פריטי מזון">
          {formData.food_items.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {formData.food_items.map((item) => (
                <Badge key={item.id} variant="outline">
                  {item.name}
                </Badge>
              ))}
            </div>
          ) : (
            <Missing />
          )}
        </SummaryRow>
      </SummarySection>

      {/* Supervision */}
      <SummarySection id="summary-supervision" title="פיקוח וכשרות" icon={ScrollText}>
        <SummaryRow label="שם המשגיח">
          {formData.supervisor.name ? <span className="font-medium">{formData.supervisor.name}</span> : <Missing />}
        </SummaryRow>
        <SummaryRow label="פרטי התקשרות">
          {formData.supervisor.contact_info ? (
            <span dir="auto">{formData.supervisor.contact_info}</span>
          ) : (
            <Missing />
          )}
        </SummaryRow>
        <SummaryRow label="רשות הפיקוח">{formData.supervisor.authority || <Missing />}</SummaryRow>
        <SummaryRow label="אישור כשרות">
          {formData.kosher_certificate.certificate ? (
            <span className="inline-flex items-center gap-1.5 text-valid">
              <Check className="h-4 w-4" aria-hidden />
              הועלה
            </span>
          ) : (
            <Missing>לא הועלה</Missing>
          )}
        </SummaryRow>
        <SummaryRow label="תוקף תעודה">
          {formData.kosher_certificate.expiration_date ? (
            <span dir="ltr" className="ltr-nums">
              {format(new Date(formData.kosher_certificate.expiration_date), "dd/MM/yyyy")}
            </span>
          ) : (
            <Missing>תוקף תעודה לא צוין</Missing>
          )}
        </SummaryRow>
      </SummarySection>
    </div>
  );
}
