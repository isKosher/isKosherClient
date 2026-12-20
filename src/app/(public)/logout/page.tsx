"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import useAuth from "@/hooks/useAuth";

export default function LogoutPage() {
  const router = useRouter();
  const { logout } = useAuth();
  useEffect(() => {
    logout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  return (
    <div className="container flex flex-col items-center justify-center py-28 text-center" role="status">
      <Loader2 className="mb-4 h-6 w-6 animate-spin text-primary" aria-hidden />
      <h1 className="font-display text-2xl font-semibold text-ink">מתנתק מהמערכת...</h1>
      <p className="mt-1 text-ink-3">אנא המתן</p>
    </div>
  );
}
