import React, { useState } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { InvoiceDropZone } from "@/components/ui/InvoiceDropZone"
import { Loader2 } from "lucide-react"

interface UploadStepProps {
  onNext: (data?: any) => void
}

export default function UploadStep({ onNext }: UploadStepProps) {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  function handleFileAccepted(f: File) {
    setFile(f)
    setError("")
  }

  function handleContinue() {
    if (!file) {
      setError("יש להעלות קובץ חשבונית או לדלג")
      return
    }
    setLoading(true)
    // TODO: integrate PDF extraction here
    setTimeout(() => {
      setLoading(false)
      onNext({ file })
    }, 1000)
  }

  return (
    <Card className="w-full max-w-lg mx-auto shadow-xl border-2 border-primary/10">
      <CardHeader>
        <CardTitle className="text-center text-2xl font-bold mb-2">היי! יש לך קובץ PDF של החשבונית?</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6 items-center p-6">
        <div className="w-full">
          <InvoiceDropZone onFileAccepted={handleFileAccepted} />
        </div>
        {file && <div className="text-base text-green-700 font-bold bg-green-50 rounded-lg px-3 py-2 animate-fade-in">{file.name}</div>}
        {error && <div className="text-base text-red-600 font-bold bg-red-50 rounded-lg px-3 py-2 animate-fade-in">{error}</div>}
        <Button className="w-full h-12 text-lg font-bold mt-2 flex items-center justify-center gap-2" onClick={handleContinue} disabled={loading}>
          {loading && <Loader2 className="animate-spin h-5 w-5" />}
          {loading ? "מעלה..." : "המשך"}
        </Button>
        <Button variant="outline" className="w-full h-12 text-lg font-bold" onClick={() => onNext()}>דלג ומלא ידנית</Button>
        <div className="text-sm text-muted-foreground text-center mt-2">העלה קובץ PDF או תמונה של החשבונית ונמלא הכל אוטומטית. אפשר גם לדלג ולמלא ידנית.</div>
      </CardContent>
    </Card>
  )
} 