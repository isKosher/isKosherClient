"use client";
import React from "react";
import { KosherSupervisor } from "@/types";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Award, Mail, Phone, UserRound } from "lucide-react";
import { AVATAR_SUPERVISOR_URL } from "@/lib/constants";
import { isEmail, realSupervisors } from "@/lib/kosher";

type KosherSupervisorsListProps = {
  supervisors: KosherSupervisor[];
};

const KosherSupervisorsList: React.FC<KosherSupervisorsListProps> = ({ supervisors: allSupervisors }) => {
  // The API sends an all-null placeholder record when there are no supervisors.
  const supervisors = realSupervisors(allSupervisors);
  if (supervisors.length === 0) {
    return (
      <div className="flex items-start gap-3 rounded-lg bg-sunken/60 p-4">
        <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" aria-hidden />
        <p className="text-sm leading-relaxed text-ink-2">עדיין לא נוספו משגיחים לעסק זה.</p>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {supervisors.map((supervisor, index) => {
        const contact = supervisor.contact_info;
        const email = !!contact && isEmail(contact);
        const telNumber = contact ? contact.replace(/[^\d+]/g, "") : "";
        const href = email ? `mailto:${contact}` : telNumber ? `tel:${telNumber}` : null;
        const ContactIcon = email ? Mail : Phone;

        return (
          <li key={supervisor.id ?? index} className="rounded-lg border border-line bg-paper/60 p-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-11 w-11 border border-line bg-primary-tint text-primary">
                <AvatarImage src={AVATAR_SUPERVISOR_URL} alt="" />
                <AvatarFallback className="bg-primary-tint font-display text-base font-semibold text-primary">
                  {supervisor.name?.charAt(0) || <Award className="h-5 w-5" aria-hidden />}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{supervisor.name}</p>
                {supervisor.authority && <p className="truncate text-sm text-ink-3">{supervisor.authority}</p>}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-3 text-sm">
              <span className="font-medium text-ink-2">{email ? "דוא״ל:" : "טלפון:"}</span>
              {contact && href ? (
                <a
                  href={href}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-md font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ContactIcon className="h-4 w-4 shrink-0" aria-hidden />
                  <span dir="ltr" className="ltr-nums break-all">
                    {contact}
                  </span>
                </a>
              ) : contact ? (
                <span dir="ltr" className="ltr-nums break-all text-ink">
                  {contact}
                </span>
              ) : (
                <span className="text-ink-3">אין מידע</span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export default KosherSupervisorsList;
