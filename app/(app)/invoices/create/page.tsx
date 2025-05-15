"use client"

import { PageTransition } from "@/components/ui/page-transition"
import { InvoiceCreationWizard } from "@/components/invoices/InvoiceCreationWizard"

export default function CreateInvoicePage() {
  return (
    <PageTransition>
      <div className="space-y-6 pb-24 w-full" dir="rtl">
        <h1 className="page-heading">יצירת חשבונית</h1>
        <div className="container max-w-6xl px-4 mx-auto">
          <InvoiceCreationWizard />
        </div>
      </div>
    </PageTransition>
  )
}