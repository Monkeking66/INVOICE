import { Loader2 } from "lucide-react"

export default function OcrSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-6" dir="rtl">
      <Loader2 className="animate-spin w-8 h-8 mb-2 text-primary" />
      <span className="text-sm">מזהה נתונים...</span>
    </div>
  )
} 