"use client";

import { useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Step1BusinessDetails } from "./(stepsCreateBusiness)/step-1-business-details";
import { Step2Location } from "./(stepsCreateBusiness)/step-2-location";
import { Step3FoodAndKosher } from "./(stepsCreateBusiness)/step-3-food-and-kosher";
import { Step4Supervision } from "./(stepsCreateBusiness)/step-4-supervision";
import { Step5Summary } from "./(stepsCreateBusiness)/step-5-summary";
import { formSchema, type FormData } from "@/lib/schemaCreateBusiness";
import { StepIndicator } from "@/components/step-indicator";
import { createBusiness } from "@/app/actions/dashboardAction";

const steps = [
  { title: "פרטי העסק", component: Step1BusinessDetails },
  { title: "מיקום", component: Step2Location },
  { title: "אוכל וכשרות", component: Step3FoodAndKosher },
  { title: "פיקוח", component: Step4Supervision },
  { title: "סיכום", component: Step5Summary },
];

const stepValidationFields = {
  0: ["business_name", "business_phone", "business_details"],
  1: ["location.street_number", "location.address", "location.city", "location.region"],
  2: ["business_type", "kosher_types", "food_types", "food_items"],
  3: [
    "supervisor.name",
    "supervisor.contact_info",
    "supervisor.authority",
    "kosher_certificate.certificate",
    "kosher_certificate.expiration_date",
  ],
  4: [],
};

const defaultValues: FormData = {
  business_name: "",
  business_phone: "",
  business_details: "",
  location: {
    street_number: 0,
    address: "",
    region: "",
    location_details: "",
    city: "",
    longitude: 0,
    latitude: 0,
  },
  business_type: {
    name: "",
    id: "",
    isCustom: false,
  },
  kosher_types: [],
  food_types: [],
  food_items: [],
  supervisor: {
    name: "",
    contact_info: "",
    authority: "",
  },
  kosher_certificate: {
    certificate: "",
    expiration_date: undefined,
  },
};

export function KosherBusinessForm() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stepValidity, setStepValidity] = useState<Record<number, boolean>>({});
  const [attemptedSteps, setAttemptedSteps] = useState<Record<number, boolean>>({});

  const methods = useForm<FormData>({
    mode: "onChange",
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const onSubmit = async (data: FormData) => {
    try {
      setIsSubmitting(true);
      const result = await createBusiness(data);
      if (result.success) {
        toast.success("העסק נוצר בהצלחה!", {
          description: "הפרטים נשמרו במערכת",
        });
        methods.reset(defaultValues);
        setCurrentStep(0);
        setStepValidity({});
        setAttemptedSteps({});
        window.location.href = "/dashboard";
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      toast.error("שגיאה!", {
        description: "אירעה שגיאה בעת יצירת העסק. אנא נסה שוב.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const validateStep = async (stepIndex: number) => {
    const fieldsToValidate = stepValidationFields[stepIndex as keyof typeof stepValidationFields];
    setAttemptedSteps((prev) => ({ ...prev, [stepIndex]: true }));

    const result = await methods.trigger(fieldsToValidate as any);
    setStepValidity((prev) => ({ ...prev, [stepIndex]: result }));

    if (!result) {
      toast.error("שגיאה!", {
        description: "אנא מלא את כל השדות הנדרשים",
      });
      return false;
    }
    return true;
  };

  const nextStep = async () => {
    const isValid = await validateStep(currentStep);
    if (!isValid) return;
    setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const CurrentStepComponent = steps[currentStep].component;

  const isLastStep = currentStep === steps.length - 1;

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSubmit)}>
        {/* No overflow-hidden: step 2's inline city/street suggestion lists are absolutely positioned and must not be clipped. */}
        <Card className="shadow-lift">
          {/* Progress */}
          <nav aria-label="שלבי הוספת העסק" className="border-b border-line px-4 pb-5 pt-5 sm:px-8 md:pb-6 md:pt-7">
            <p className="mb-4 text-sm text-ink-3 md:hidden" aria-live="polite">
              <span>{`שלב ${currentStep + 1} מתוך ${steps.length}`}</span>
              <span aria-hidden className="mx-1.5">
                ·
              </span>
              <span className="font-semibold text-ink">{steps[currentStep].title}</span>
            </p>
            <ol className="flex items-start">
              {steps.map((step, index) => (
                <StepIndicator
                  key={index}
                  currentStep={currentStep}
                  stepIndex={index}
                  title={step.title}
                  isValid={stepValidity[index] || false}
                  isActive={currentStep === index}
                  wasAttempted={attemptedSteps[index] || false}
                  isLast={index === steps.length - 1}
                />
              ))}
            </ol>
          </nav>

          {/* Current step */}
          <div className="px-4 py-6 sm:px-8 sm:py-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="min-h-[360px]"
              >
                <CurrentStepComponent />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation: previous on the start side, next / save on the end side */}
          <div className="flex flex-col-reverse gap-3 rounded-b-[calc(var(--radius)+3px)] border-t border-line bg-paper/60 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <Button
              type="button"
              onClick={prevStep}
              disabled={currentStep === 0 || isSubmitting}
              variant="outline"
              className="w-full sm:w-auto sm:min-w-32"
            >
              <ChevronRight aria-hidden />
              הקודם
            </Button>

            {isLastStep ? (
              <Button key="submit" type="submit" disabled={isSubmitting} className="w-full sm:w-auto sm:min-w-40">
                {isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin" aria-hidden />
                    שומר את העסק…
                  </>
                ) : (
                  <>
                    שמירת העסק
                    <ChevronLeft aria-hidden />
                  </>
                )}
              </Button>
            ) : (
              <Button
                key="next"
                type="button"
                onClick={nextStep}
                disabled={currentStep === steps.length - 1 || isSubmitting}
                className="w-full sm:w-auto sm:min-w-32"
              >
                הבא
                <ChevronLeft aria-hidden />
              </Button>
            )}
          </div>
        </Card>
      </form>
    </FormProvider>
  );
}
