import React from "react"

interface PreviewStepProps {
  data: any
  onBack: () => void
  onSubmit: () => void
}

export default function PreviewStep({ data, onBack, onSubmit }: PreviewStepProps) {
  return (
    <div className="flex flex-col gap-4 w-full items-center">
      <h2 className="text-lg font-bold text-center">תצוגה מקדימה</h2>
      <div className="w-full bg-white rounded-xl shadow p-4 flex flex-col gap-2 text-right">
        <div><span className="font-bold">לקוח:</span> {data.recipient}</div>
        <div><span className="font-bold">מספר חשבונית:</span> {data.invoiceNumber}</div>
        <div><span className="font-bold">סכום כולל מע"מ:</span> {data.totalWithVat}</div>
        <div><span className="font-bold">תאריך הנפקה:</span> {data.issueDate}</div>
        <div><span className="font-bold">תאריך לתשלום:</span> {data.dueDate}</div>
        <div><span className="font-bold">עוסק/ח.פ/ת.ז:</span> {data.recipientId}</div>
        <div><span className="font-bold">הערות:</span> {data.notes}</div>
        <div><span className="font-bold">תזכורות:</span> {[data.reminder1, data.reminder2, data.reminder3].filter(Boolean).join(", ")}</div>
        <div><span className="font-bold">אופן תשלום:</span> {data.paymentMethod}</div>
      </div>
      <div className="flex gap-2 mt-4 w-full">
        <button type="button" className="flex-1 py-2 rounded-lg border border-primary text-primary font-medium bg-background" onClick={onBack}>חזור</button>
        <button type="button" className="flex-1 py-2 rounded-lg bg-primary text-white font-bold" onClick={onSubmit}>אשר והוסף חשבונית</button>
      </div>
    </div>
  )
} 