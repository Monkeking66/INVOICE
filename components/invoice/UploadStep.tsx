import React, { useState } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { InvoiceDropZone } from "@/components/ui/InvoiceDropZone"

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
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-center text-lg">היי! יש לך קובץ PDF של החשבונית?</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 items-center">
        <div className="w-full">
          <InvoiceDropZone onFileAccepted={handleFileAccepted} />
        </div>
        {file && <div className="text-sm text-green-700 font-medium">{file.name}</div>}
        {error && <div className="text-sm text-red-600 font-medium">{error}</div>}
        <Button className="w-full mt-2" onClick={handleContinue} disabled={loading}>
          {loading ? "מעלה..." : "המשך"}
        </Button>
        <Button variant="outline" className="w-full" onClick={() => onNext()}>דלג ומלא ידנית</Button>
        <div className="text-xs text-muted-foreground text-center mt-2">העלה קובץ PDF או תמונה של החשבונית ונמלא הכל אוטומטית. אפשר גם לדלג ולמלא ידנית.</div>
      </CardContent>
    </Card>
  )
} 