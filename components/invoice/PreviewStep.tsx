import React from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { motion } from "framer-motion"

interface PreviewStepProps {
  data: any
  onBack: () => void
  onSubmit: () => void
}

export default function PreviewStep({ data, onBack, onSubmit }: PreviewStepProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      <Card className="w-full max-w-lg mx-auto shadow-xl border-2 border-primary/10">
        <CardHeader>
          <CardTitle className="text-center text-2xl font-bold mb-2">תצוגה מקדימה</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6 p-6">
          <div className="w-full bg-white rounded-xl shadow p-4 flex flex-col gap-4 text-right border border-muted-foreground/10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><span className="font-bold">לקוח:</span> {data.recipient}</div>
              <div><span className="font-bold">מספר חשבונית:</span> {data.invoiceNumber}</div>
              <div><span className="font-bold">סכום כולל מע"מ:</span> {data.totalWithVat}</div>
              <div><span className="font-bold">תאריך הנפקה:</span> {data.issueDate}</div>
              <div><span className="font-bold">תאריך לתשלום:</span> {data.dueDate}</div>
              <div><span className="font-bold">עוסק/ח.פ/ת.ז:</span> {data.recipientId}</div>
              <div className="md:col-span-2"><span className="font-bold">הערות:</span> {data.notes}</div>
              <div className="md:col-span-2"><span className="font-bold">תזכורות:</span> {[data.reminder1, data.reminder2, data.reminder3].filter(Boolean).join(", ")}</div>
              <div className="md:col-span-2"><span className="font-bold">אופן תשלום:</span> {data.paymentMethod}</div>
            </div>
          </div>
          <div className="flex gap-4 mt-6 w-full">
            <button type="button" className="flex-1 h-12 rounded-lg border border-primary text-primary font-bold bg-background text-lg" onClick={onBack}>חזור</button>
            <button type="button" className="flex-1 h-12 rounded-lg bg-primary text-white font-bold text-lg" onClick={onSubmit}>אשר והוסף חשבונית</button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
} 