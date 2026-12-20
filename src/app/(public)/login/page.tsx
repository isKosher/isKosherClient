"use client";

import { Button } from "@/components/ui/button";
import { FcGoogle } from "react-icons/fc";
import { useRouter } from "next/navigation";
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { auth } from "@/lib/firebaseConfig";
import { useState } from "react";
import { AlertCircle, FileCheck2, Loader2, MapPinned, Store } from "lucide-react";
import useAuth from "@/hooks/useAuth";
import { SealMark } from "@/components/brand/logo";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    setIsLoading(true);
    setError(null);
    const provider = new GoogleAuthProvider();

    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      await login(user);

      router.push("/dashboard");
    } catch (error) {
      console.error("Error logging in with Google:", error);
      setError(error instanceof Error ? error.message : "Failed to login");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container grid items-center gap-10 py-10 md:py-16 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-16">
      <div className="order-2 lg:order-1">
        <p className="text-sm font-medium text-gold-ink">לבעלי עסקים</p>
        <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-ink md:text-[2.75rem]">
          הציגו את הכשרות של העסק שלכם — בצורה ברורה ואמינה
        </h1>
        <ul className="mt-8 space-y-5">
          {[
            { icon: Store, title: "פרטי העסק", body: "שם, סוג המקום, כתובת, תפריט ותמונות." },
            { icon: FileCheck2, title: "תעודות ומשגיחים", body: "העלאת תעודת הכשרות ותאריך התוקף, ופרטי המשגיח." },
            { icon: MapPinned, title: "נמצאים במפה", body: "לקוחות מוצאים אתכם בחיפוש לפי מיקום, עיר וכשרות." },
          ].map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex items-start gap-4">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-tint text-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="font-semibold text-ink">{title}</p>
                <p className="mt-0.5 text-sm text-ink-2">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="order-1 rounded-2xl border border-line bg-surface p-6 shadow-lift sm:p-8 lg:order-2">
        <SealMark className="h-12 w-12" />
        <h2 className="mt-5 font-display text-2xl font-semibold text-ink">כניסה לניהול העסק</h2>
        <p className="mt-1.5 text-sm text-ink-2">התחברו עם חשבון Google כדי לנהל את פרטי העסק והכשרות.</p>

        {error && (
          <div role="alert" className="mt-5 flex items-start gap-2 rounded-lg bg-expired-tint p-3 text-sm text-expired">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              ההתחברות לא הצליחה. נסו שוב.
              <span className="mt-1 block text-xs opacity-80" dir="ltr">
                {error}
              </span>
            </span>
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          size="lg"
          className="mt-6 w-full gap-3 text-base"
          onClick={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? <Loader2 className="animate-spin" aria-hidden /> : <FcGoogle className="!size-5" aria-hidden />}
          {isLoading ? "מתחבר..." : "התחבר עם Google"}
        </Button>

        <p className="mt-5 text-xs leading-relaxed text-ink-3">
          הכניסה מיועדת לבעלי עסקים ולמנהלי האתר. אין צורך בהתחברות כדי לחפש מסעדות.
        </p>
      </div>
    </div>
  );
}
