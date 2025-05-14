import React, { useState } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

interface ReviewStepProps {
  data: any
  onBack: () => void
  onNext: (data: any) => void
}

export default function ReviewStep({ data, onBack, onNext }: ReviewStepProps) {
  const [fields, setFields] = useState({
    recipient: data.recipient || "",
    invoiceNumber: data.invoiceNumber || "",
    totalWithVat: data.totalWithVat || "",
    issueDate: data.issueDate || "",
    dueDate: data.dueDate || "",
    recipientId: data.recipientId || "",
  })

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFields({ ...fields, [e.target.name]: e.target.value })
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-center text-lg">בדוק את פרטי החשבונית</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <label className="text-sm font-medium" htmlFor="recipient">לקוח</label>
        <Input name="recipient" id="recipient" value={fields.recipient} onChange={handleChange} placeholder="לקוח" />
        <label className="text-sm font-medium" htmlFor="invoiceNumber">מספר חשבונית</label>
        <Input name="invoiceNumber" id="invoiceNumber" value={fields.invoiceNumber} onChange={handleChange} placeholder="מספר חשבונית" />
        <label className="text-sm font-medium" htmlFor="totalWithVat">סכום כולל מע"מ</label>
        <Input name="totalWithVat" id="totalWithVat" value={fields.totalWithVat} onChange={handleChange} placeholder='סכום כולל מע"מ' />
        <label className="text-sm font-medium" htmlFor="issueDate">תאריך הנפקה</label>
        <Input name="issueDate" id="issueDate" value={fields.issueDate} onChange={handleChange} placeholder="תאריך הנפקה" />
        <label className="text-sm font-medium" htmlFor="dueDate">תאריך לתשלום</label>
        <Input name="dueDate" id="dueDate" value={fields.dueDate} onChange={handleChange} placeholder="תאריך לתשלום" />
        <label className="text-sm font-medium" htmlFor="recipientId">עוסק/ח.פ/ת.ז</label>
        <Input name="recipientId" id="recipientId" value={fields.recipientId} onChange={handleChange} placeholder="עוסק/ח.פ/ת.ז" />
        <div className="flex gap-2 mt-4">
          <Button type="button" variant="outline" className="flex-1" onClick={onBack}>חזור</Button>
          <Button type="submit" className="flex-1" onClick={() => onNext(fields)}>המשך</Button>
        </div>
      </CardContent>
    </Card>
  )
} 