import React, { useState } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"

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
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      <Card className="w-full max-w-lg mx-auto shadow-xl border-2 border-primary/10">
        <CardHeader>
          <CardTitle className="text-center text-2xl font-bold mb-2">בדוק את פרטי החשבונית</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6 p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block" htmlFor="recipient">לקוח</label>
              <Input name="recipient" id="recipient" value={fields.recipient} onChange={handleChange} placeholder="לקוח" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block" htmlFor="invoiceNumber">מספר חשבונית</label>
              <Input name="invoiceNumber" id="invoiceNumber" value={fields.invoiceNumber} onChange={handleChange} placeholder="מספר חשבונית" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block" htmlFor="totalWithVat">סכום כולל מע"מ</label>
              <Input name="totalWithVat" id="totalWithVat" value={fields.totalWithVat} onChange={handleChange} placeholder='סכום כולל מע"מ' />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block" htmlFor="issueDate">תאריך הנפקה</label>
              <Input name="issueDate" id="issueDate" value={fields.issueDate} onChange={handleChange} placeholder="תאריך הנפקה" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block" htmlFor="dueDate">תאריך לתשלום</label>
              <Input name="dueDate" id="dueDate" value={fields.dueDate} onChange={handleChange} placeholder="תאריך לתשלום" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block" htmlFor="recipientId">עוסק/ח.פ/ת.ז</label>
              <Input name="recipientId" id="recipientId" value={fields.recipientId} onChange={handleChange} placeholder="עוסק/ח.פ/ת.ז" />
            </div>
          </div>
          <div className="flex gap-4 mt-6">
            <Button type="button" variant="outline" className="flex-1 h-12 text-lg font-bold" onClick={onBack}>חזור</Button>
            <Button type="submit" className="flex-1 h-12 text-lg font-bold" onClick={() => onNext(fields)}>המשך</Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
} 