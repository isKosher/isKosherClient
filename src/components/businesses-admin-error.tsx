import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function BusinessesAdminError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Alert
      className="flex flex-col items-center gap-2 rounded-xl border-expired/25 bg-expired-tint/40 px-5 py-8 text-center text-ink"
      dir="rtl"
    >
      <span className="mb-1 inline-flex h-11 w-11 items-center justify-center rounded-full bg-expired-tint text-expired">
        <AlertTriangle className="h-5 w-5" aria-hidden />
      </span>
      <AlertTitle className="font-display text-lg font-semibold text-ink">אירעה שגיאה</AlertTitle>
      <AlertDescription className="mb-3 max-w-sm justify-items-center text-center text-sm leading-relaxed text-ink-2">
        {message || "אירעה שגיאה בטעינת העסקים. נסו לרענן את הדף או לנסות שוב מאוחר יותר."}
      </AlertDescription>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RefreshCw aria-hidden />
          נסו שוב
        </Button>
      )}
    </Alert>
  );
}
