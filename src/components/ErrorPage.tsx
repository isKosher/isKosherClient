"use client";
import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

const ErrorPage = () => {
  return (
    <div className="container flex flex-col items-center py-24 text-center" role="alert">
      <span className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-expired-tint text-expired">
        <AlertCircle className="h-7 w-7" aria-hidden />
      </span>
      <h1 className="font-display text-3xl font-semibold text-ink">שגיאה בטעינת הנתונים</h1>
      <p className="mt-2 max-w-md text-ink-2">לא ניתן לטעון את נתוני העסקים. אנא נסה שוב מאוחר יותר.</p>
      <Button className="mt-6" onClick={() => window.location.reload()}>
        <RotateCcw aria-hidden /> נסה שוב
      </Button>
    </div>
  );
};

export default ErrorPage;
