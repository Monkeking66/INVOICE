import React, { useRef, useState } from "react"
import { Upload } from "lucide-react"

interface InvoiceDropZoneProps {
  onFileAccepted: (file: File) => void
}

const ACCEPTED_TYPES = ["application/pdf", "image/png", "image/jpeg"]
const MAX_SIZE_MB = 10

export function InvoiceDropZone({ onFileAccepted }: InvoiceDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)
  const [error, setError] = useState("")

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const file = files[0]
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("פורמט קובץ לא נתמך. יש להעלות PDF, PNG או JPG בלבד.")
      return
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError("הקובץ חורג מהמגבלה של 10MB.")
      return
    }
    setError("")
    onFileAccepted(file)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragActive(false)
    handleFiles(e.dataTransfer.files)
  }

  return (
    <div
      className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${dragActive ? "border-primary bg-primary/5" : "border-muted"}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={e => { e.preventDefault(); setDragActive(true) }}
      onDragLeave={e => { e.preventDefault(); setDragActive(false) }}
      onDrop={handleDrop}
      tabIndex={0}
      role="button"
      aria-label="העלאת חשבונית"
    >
      <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
        <Upload className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="font-medium mb-1">העלאת חשבונית</h3>
      <p className="text-sm text-muted-foreground mb-4">
        גרור ושחרר קובץ PDF, PNG או JPG או לחץ לבחירת קובץ
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/png,image/jpeg"
        className="hidden"
        onChange={e => handleFiles(e.target.files)}
      />
      {error && <div className="mt-2 text-red-600 text-sm font-medium">{error}</div>}
    </div>
  )
} 