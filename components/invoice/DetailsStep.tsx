import React, { useState } from "react"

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
    <form className="flex flex-col gap-4 w-full" onSubmit={e => { e.preventDefault(); onNext(fields) }}>
      <h2 className="text-lg font-bold text-center">השלם פרטים אחרונים</h2>
      <select name="reminder1" value={fields.reminder1} onChange={handleChange} className="input w-full">
        <option value="">תזכורת ראשונה (לא חובה)</option>
        {[...Array(7)].map((_, i) => <option key={i+1} value={i+1}>{i+1 === 1 ? "יום לפני" : `${i+1} ימים לפני`}</option>)}
      </select>
      <select name="reminder2" value={fields.reminder2} onChange={handleChange} className="input w-full" disabled={!fields.reminder1}>
        <option value="">תזכורת שניה (לא חובה)</option>
        {fields.reminder1 && [...Array(Number(fields.reminder1)-1)].map((_, i) => <option key={i+1} value={i+1}>{i+1 === 1 ? "יום לפני" : `${i+1} ימים לפני`}</option>)}
      </select>
      <select name="reminder3" value={fields.reminder3} onChange={handleChange} className="input w-full" disabled={!fields.reminder2}>
        <option value="">תזכורת שלישית (לא חובה)</option>
        {fields.reminder2 && [...Array(Number(fields.reminder2)-1)].map((_, i) => <option key={i+1} value={i+1}>{i+1 === 1 ? "יום לפני" : `${i+1} ימים לפני`}</option>)}
      </select>
      <select name="paymentMethod" value={fields.paymentMethod} onChange={handleChange} className="input w-full">
        <option value="">בחר אופן תשלום</option>
        {paymentMethods.map(pm => <option key={pm.value} value={pm.value}>{pm.label}</option>)}
      </select>
      <textarea name="notes" value={fields.notes} onChange={handleChange} placeholder="הערות (לא חובה)" className="input w-full min-h-[80px]" />
      <div className="flex gap-2 mt-4">
        <button type="button" className="flex-1 py-2 rounded-lg border border-primary text-primary font-medium bg-background" onClick={onBack}>חזור</button>
        <button type="submit" className="flex-1 py-2 rounded-lg bg-primary text-white font-bold">המשך</button>
      </div>
    </form>
  )
} 