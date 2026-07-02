"use client";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmergencyBanner } from "@/components/EmergencyBanner";
import { StepCategory } from "@/components/form/StepCategory";
import { StepLocation } from "@/components/form/StepLocation";
import { StepDescription } from "@/components/form/StepDescription";
import { StepSeverity } from "@/components/form/StepSeverity";
import { StepPhoto } from "@/components/form/StepPhoto";
import { StepContact } from "@/components/form/StepContact";
import { StepReview } from "@/components/form/StepReview";
import { StepConfirmation } from "@/components/form/StepConfirmation";
import type { FormState } from "@/types";
import { APP_CONFIG } from "@/lib/config";

const TOTAL_STEPS = 7;
const STEP_LABELS = [
  "Category",
  "Location",
  "Description",
  "Severity",
  "Photo",
  "Contact",
  "Review",
];

const INITIAL_FORM: FormState = {
  step: 1,
  category: "other",
  subType: "",
  description: "",
  severity: "medium",
  latitude: null,
  longitude: null,
  address: "",
  photoUrl: null,
  photoFile: null,
  reporterName: "",
  reporterEmail: "",
  reporterPhone: "",
  wantsUpdates: false,
  anonymous: false,
};

export default function NewReportPage() {
  const { data: session } = useSession();
  const [form, setFormState] = useState<FormState>(INITIAL_FORM);

  // Pre-fill contact details when the user signs in
  useEffect(() => {
    if (session?.user) {
      setFormState((prev) => ({
        ...prev,
        reporterName: prev.reporterName || session.user.name || "",
        reporterEmail: prev.reporterEmail || session.user.email || "",
      }));
    }
  }, [session]);
  const [showEmergency, setShowEmergency] = useState(false);
  const [emergencyDismissed, setEmergencyDismissed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ referenceNumber: string; routedTo: string } | null>(null);

  function setForm(partial: Partial<FormState>) {
    setFormState((prev) => ({ ...prev, ...partial }));
  }

  function next() { setForm({ step: form.step + 1 }); window.scrollTo(0, 0); }
  function back() { setForm({ step: form.step - 1 }); window.scrollTo(0, 0); }
  function goTo(step: number) { setForm({ step }); window.scrollTo(0, 0); }

  // On description step advance: check emergency before going to severity
  function handleDescriptionNext() {
    // We'll let the StepDescription component's live API call handle suggestions,
    // and check emergency inline here
    const desc = form.description.toLowerCase();
    const emergencyTerms = ["fire", "gas leak", "power line", "downed wire", "electrocut", "gushing", "flooding into", "injured", "trapped", "explosion"];
    const isEmergency = emergencyTerms.some((t) => desc.includes(t));
    if (isEmergency && !emergencyDismissed) {
      setShowEmergency(true);
    } else {
      next();
    }
  }

  async function handleSubmit() {
    setSubmitting(true);
    setSubmitError(null);

    try {
      // Upload photo first if present
      let photoUrl: string | null = form.photoUrl;
      if (form.photoFile) {
        const uploadData = new FormData();
        uploadData.append("file", form.photoFile);
        const uploadRes = await fetch("/api/upload", { method: "POST", body: uploadData });
        if (uploadRes.ok) {
          const { url } = await uploadRes.json();
          photoUrl = url;
        }
        // Photo upload failure is non-fatal — we continue without the photo
      }

      const payload = {
        category: form.category,
        subType: form.subType || undefined,
        description: form.description,
        severity: form.severity,
        latitude: form.latitude!,
        longitude: form.longitude!,
        address: form.address,
        photoUrl,
        userId: session?.user?.id ?? undefined,
        reporter:
          form.reporterName || form.reporterEmail || form.reporterPhone
            ? {
                name: form.reporterName || undefined,
                email: form.reporterEmail || undefined,
                phone: form.reporterPhone || undefined,
                wantsUpdates: form.wantsUpdates,
                anonymous: false,
              }
            : undefined,
      };

      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      setSubmitted({ referenceNumber: data.referenceNumber, routedTo: data.routedTo });
    } catch {
      setSubmitError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // Confirmation screen
  if (submitted) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 w-full max-w-lg">
          <StepConfirmation
            referenceNumber={submitted.referenceNumber}
            routedTo={submitted.routedTo}
          />
        </div>
      </main>
    );
  }

  return (
    <>
      {showEmergency && (
        <EmergencyBanner
          onDismiss={() => {
            setShowEmergency(false);
            setEmergencyDismissed(true);
            next();
          }}
        />
      )}

      <main className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-lg mx-auto">
          {/* Header */}
          <div className="mb-6">
            <a href="/" className="text-sm text-blue-600 hover:underline">← {APP_CONFIG.appName}</a>
            <h1 className="text-lg font-bold text-gray-900 mt-1">Report a municipal issue</h1>
          </div>

          {/* Progress */}
          <div className="mb-6">
            <ProgressBar current={form.step} total={TOTAL_STEPS} labels={STEP_LABELS} />
          </div>

          {/* Step card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            {form.step === 1 && (
              <StepCategory form={form} setForm={setForm} onNext={next} />
            )}
            {form.step === 2 && (
              <StepLocation form={form} setForm={setForm} onNext={next} onBack={back} />
            )}
            {form.step === 3 && (
              <StepDescription form={form} setForm={setForm} onNext={handleDescriptionNext} onBack={back} />
            )}
            {form.step === 4 && (
              <StepSeverity form={form} setForm={setForm} onNext={next} onBack={back} />
            )}
            {form.step === 5 && (
              <StepPhoto form={form} setForm={setForm} onNext={next} onBack={back} />
            )}
            {form.step === 6 && (
              <StepContact form={form} setForm={setForm} onNext={next} onBack={back} />
            )}
            {form.step === 7 && (
              <StepReview
                form={form}
                onSubmit={handleSubmit}
                onBack={back}
                onGoToStep={goTo}
                submitting={submitting}
                submitError={submitError}
              />
            )}
          </div>

          {/* Emergency note always visible */}
          <p className="mt-4 text-center text-xs text-gray-400">
            Life-threatening emergency? Call <strong>{APP_CONFIG.emergencyNumber}</strong> immediately.
          </p>
        </div>
      </main>
    </>
  );
}
