import React, { useState } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { motion } from "framer-motion"

interface DetailsStepProps {
  data: any
  onBack: () => void
  onNext: (data: any) => void
}

const paymentMethods = [
  { value: "bank_transfer", label: "העברה בנקאית" },
  { value: "credit_card", label: "אשראי" },
  { value: "cash", label: "מזומן" },
  { value: "check", label: "צ׳ק" },
]

export default function DetailsStep({ data, onBack, onNext }: DetailsStepProps) {
  const [fields, setFields] = useState({
    notes: data.notes || "",
    reminder1: data.reminder1 || "",
    reminder2: data.reminder2 || "",
    reminder3: data.reminder3 || "",
    paymentMethod: data.paymentMethod || "",
  })

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setFields({ ...fields, [e.target.name]: e.target.value })
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}>
      <Card className="w-full max-w-lg mx-auto shadow-xl border-2 border-primary/10">
        <CardHeader>
          <CardTitle className="text-center text-2xl font-bold mb-2">השלם פרטים אחרונים</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6 p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <select name="reminder1" value={fields.reminder1} onChange={handleChange} className="input w-full">
                <option value="">תזכורת ראשונה (לא חובה)</option>
                {[...Array(7)].map((_, i) => <option key={i+1} value={i+1}>{i+1 === 1 ? "יום לפני" : `${i+1} ימים לפני`}</option>)}
              </select>
            </div>
            <div>
              <select name="reminder2" value={fields.reminder2} onChange={handleChange} className="input w-full" disabled={!fields.reminder1}>
                <option value="">תזכורת שניה (לא חובה)</option>
                {fields.reminder1 && [...Array(Number(fields.reminder1)-1)].map((_, i) => <option key={i+1} value={i+1}>{i+1 === 1 ? "יום לפני" : `${i+1} ימים לפני`}</option>)}
              </select>
            </div>
            <div>
              <select name="reminder3" value={fields.reminder3} onChange={handleChange} className="input w-full" disabled={!fields.reminder2}>
                <option value="">תזכורת שלישית (לא חובה)</option>
                {fields.reminder2 && [...Array(Number(fields.reminder2)-1)].map((_, i) => <option key={i+1} value={i+1}>{i+1 === 1 ? "יום לפני" : `${i+1} ימים לפני`}</option>)}
              </select>
            </div>
            <div>
              <select name="paymentMethod" value={fields.paymentMethod} onChange={handleChange} className="input w-full">
                <option value="">בחר אופן תשלום</option>
                {paymentMethods.map(pm => <option key={pm.value} value={pm.value}>{pm.label}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <textarea name="notes" value={fields.notes} onChange={handleChange} placeholder="הערות (לא חובה)" className="input w-full min-h-[80px]" />
            </div>
          </div>
          <div className="flex gap-4 mt-6">
            <button type="button" className="flex-1 h-12 rounded-lg border border-primary text-primary font-bold bg-background text-lg" onClick={onBack}>חזור</button>
            <button type="submit" className="flex-1 h-12 rounded-lg bg-primary text-white font-bold text-lg">המשך</button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
} 