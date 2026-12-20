import { Check, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepIndicatorProps {
  currentStep: number;
  stepIndex: number;
  title: string;
  isValid: boolean;
  isActive: boolean;
  wasAttempted: boolean;
  /** The last step has no connector line after it. */
  isLast?: boolean;
}

/**
 * One step of the wizard's progress track. Render inside an `<ol className="flex">`.
 * Completed = filled primary with a check, current = tinted with a ring, upcoming = hairline outline.
 */
export function StepIndicator({
  currentStep,
  stepIndex,
  title,
  isValid,
  isActive,
  wasAttempted,
  isLast = false,
}: StepIndicatorProps) {
  const hasError = !isValid && isActive && wasAttempted;
  const isCompleted = !isActive && (isValid || stepIndex < currentStep);
  const connectorDone = stepIndex < currentStep;

  return (
    <li className="relative flex min-w-0 flex-1 flex-col items-center" aria-current={isActive ? "step" : undefined}>
      {/* Connector to the next step (towards the inline end — left in RTL) */}
      {!isLast && (
        <span
          aria-hidden
          className={cn(
            "absolute top-4 h-px start-[calc(50%+1.5rem)] end-[calc(-50%+1.5rem)] transition-colors duration-300",
            connectorDone ? "bg-primary" : "bg-line-strong"
          )}
        />
      )}

      <span
        aria-hidden
        className={cn(
          "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors duration-200",
          isActive
            ? hasError
              ? "bg-expired-tint text-expired ring-2 ring-destructive ring-offset-2 ring-offset-surface"
              : "bg-primary-tint text-primary ring-2 ring-primary ring-offset-2 ring-offset-surface"
            : isCompleted
              ? "bg-primary text-primary-foreground"
              : "border border-line-strong bg-surface text-ink-3"
        )}
      >
        {isValid ? (
          <Check className="h-4 w-4" strokeWidth={2.5} />
        ) : hasError ? (
          <AlertCircle className="h-4 w-4" />
        ) : (
          <span>{stepIndex + 1}</span>
        )}
      </span>

      {/* Label: visible on md+, screen-reader only on mobile (the form shows the current step name there) */}
      <span
        className={cn(
          "sr-only md:not-sr-only md:mt-2.5 md:block md:px-1 md:text-center md:text-[13px] md:leading-snug",
          isActive ? "md:font-semibold md:text-ink" : isCompleted ? "md:font-medium md:text-ink-2" : "md:text-ink-3",
          hasError && "md:text-destructive"
        )}
      >
        <span className="sr-only">{`שלב ${stepIndex + 1}: `}</span>
        {title}
        {isCompleted && isValid && <span className="sr-only"> (הושלם)</span>}
        {hasError && <span className="sr-only"> (יש שדות שדורשים תיקון)</span>}
      </span>
    </li>
  );
}
