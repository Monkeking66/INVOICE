"use client";

import React, { useState } from "react"
import UploadStep from "@/components/invoice/UploadStep"
import ReviewStep from "@/components/invoice/ReviewStep"
import DetailsStep from "@/components/invoice/DetailsStep"
import PreviewStep from "@/components/invoice/PreviewStep"

const steps = [
  { key: "upload", label: "העלה חשבונית" },
  { key: "review", label: "בדוק ואשר" },
  { key: "details", label: "השלם פרטים" },
  { key: "preview", label: "תצוגה מקדימה" },
]

export default function MultiStepInvoiceForm() {
  const [currentStep, setCurrentStep] = useState(0)
  const [formData, setFormData] = useState({})

  // Mobile-first, RTL
  return (
    <div dir="rtl" className="w-full max-w-md mx-auto p-4 flex flex-col min-h-screen bg-background">
      {/* Progress Bar */}
      <div className="flex justify-between items-center mb-6">
        {steps.map((step, idx) => (
          <div key={step.key} className={`flex-1 text-center text-xs ${idx === currentStep ? 'font-bold text-primary' : 'text-muted-foreground'}`}>{step.label}</div>
        ))}
      </div>
      <div className="flex-1 flex flex-col justify-center">
        {currentStep === 0 && (
          <UploadStep onNext={data => { setFormData({ ...formData, ...data }); setCurrentStep(1) }} />
        )}
        {currentStep === 1 && (
          <ReviewStep data={formData} onBack={() => setCurrentStep(0)} onNext={data => { setFormData({ ...formData, ...data }); setCurrentStep(2) }} />
        )}
        {currentStep === 2 && (
          <DetailsStep data={formData} onBack={() => setCurrentStep(1)} onNext={data => { setFormData({ ...formData, ...data }); setCurrentStep(3) }} />
        )}
        {currentStep === 3 && (
          <PreviewStep data={formData} onBack={() => setCurrentStep(2)} onSubmit={() => {/* TODO: handle submit */}} />
        )}
      </div>
    </div>
  )
} 