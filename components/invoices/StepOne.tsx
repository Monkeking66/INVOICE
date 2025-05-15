import React from 'react'
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { InvoiceDropZone } from '@/components/ui/InvoiceDropZone'
import { useInvoiceCreation } from './InvoiceCreationContext'
import OcrSpinner from '@/components/ui/OcrSpinner'
import { CalendarDate } from '@internationalized/date'
import { toast } from '@/hooks/use-toast'

export function StepOne() {
  const { state, dispatch } = useInvoiceCreation()
  
  // Handle invoice file upload and extraction
  const handleInvoiceFile = async (file: File) => {
    dispatch({ type: 'SET_PDF_FILE', payload: file })
    dispatch({ type: 'SET_OCR_LOADING', payload: true })
    
    let extractedText = ''
    try {
      console.log('===> Start handleInvoiceFile, file:', file)
      
      if (file.type === 'application/pdf') {
        console.log('===> PDF file detected, uploading to /api/pdf-extract...')
        const formData = new FormData()
        formData.append('file', file)
        
        const res = await fetch('/api/pdf-extract', {
          method: 'POST',
          body: formData,
        })
        
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'שגיאה בחילוץ PDF')
        
        extractedText = data.text
        console.log('===> Extracted text from PDF (server):', extractedText)
      } else if (file.type === 'image/png' || file.type === 'image/jpeg') {
        console.log('===> Image file detected, importing tesseract.js...')
        const Tesseract = await import('tesseract.js')
        const { data: { text } } = await Tesseract.recognize(file, 'heb+eng')
        extractedText = text
        console.log('===> Extracted text from image:', extractedText)
      } else {
        throw new Error('סוג קובץ לא נתמך: ' + file.type)
      }
      
      // Process extracted text to find data
      const lines = extractedText.split('\n').map(line => line.trim()).filter(line => line.length > 0)
      
      // Extract recipient ID (מספר עוסק/ח.פ/ת.ז)
      let recipientId = ""
      let idLineIdx = lines.findIndex(line => line.includes('מספר עוסק/ח.פ/ת.ז'))
      if (idLineIdx !== -1) {
        for (let i = idLineIdx + 1; i < idLineIdx + 7 && i < lines.length; i++) {
          const line = lines[i].trim()
          if (/^[0-9]{6,}$/.test(line)) {
            recipientId = line
            break
          }
        }
      }
      
      // Fallback: search for מספר עוסק/ח.פ/ת.ז in the entire document
      if (!recipientId) {
        const recipientIdMatch = extractedText.match(/מספר עוסק\/ח\.פ\/ת\.ז[:\s]*([0-9]+)/)
        if (recipientIdMatch) recipientId = recipientIdMatch[1].trim()
      }
      
      // Another fallback: first number after ח.פ or עוסק מורשה
      if (!recipientId) {
        const idMatch = extractedText.match(/(?:ח\.פ|עוסק מורשה)[^\d]*(\d{5,})/)
        if (idMatch) recipientId = idMatch[1].trim()
      }
      
      // Invoice number
      const invoiceNumberMatch = extractedText.match(/(\d{4,}) רפסמ/)
      const invoiceNumber = invoiceNumberMatch ? invoiceNumberMatch[1].trim() : ''
      
      // Total amount including VAT
      const grandTotalMatch = extractedText.match(/:כ"הס₪?\s*([\d,.]+)/)
      const totalWithVat = grandTotalMatch ? grandTotalMatch[1].replace(/,/g, '') : ''
      
      // Due date
      const dueDateMatch = extractedText.match(/(\d{2}\/\d{2}\/\d{4}) לתשלום עד/)
      let dueDate = null
      if (dueDateMatch) {
        const d = dueDateMatch[1].split('/')
        if (d.length === 3) dueDate = new CalendarDate(+d[2], +d[1], +d[0])
      }
      
      // Issue date (first date in the document)
      const dateMatch = extractedText.match(/(\d{2}\/\d{2}\/\d{4})/)
      let issueDate = state.issueDate
      if (dateMatch) {
        const d = dateMatch[1].split('/')
        if (d.length === 3) issueDate = new CalendarDate(+d[2], +d[1], +d[0])
      }
      
      // Description
      const descMatch = extractedText.match(/תיאור[:\s]*([\w\s]+)/)
      const description = descMatch ? descMatch[1].trim() : ''
      
      // Recipient (לכבוד)
      const recipientMatch = extractedText.match(/לכבוד[:\s]*([^\n]+)/)
      let recipient = recipientMatch ? recipientMatch[1].trim() : ''
      
      // Client name (if no recipient found)
      if (!recipient) {
        const clientMatch = extractedText.match(/לקוח[:\s]*([\w\s]+)/)
        if (clientMatch) recipient = clientMatch[1].trim()
      }
      
      // Update form state with extracted data
      dispatch({
        type: 'SET_INVOICE_DETAILS',
        payload: {
          recipientId,
          invoiceNumber,
          totalWithVat,
          dueDate,
          issueDate,
          description,
          recipient
        }
      })
      
      toast({ title: 'השדות מולאו אוטומטית—בדוק וערוך במידת הצורך' })
    } catch (err: any) {
      console.error('===> handleInvoiceFile ERROR:', err)
      dispatch({
        type: 'SET_ERROR',
        payload: 'שגיאה בזיהוי הנתונים מהקובץ: ' + (err?.message || err)
      })
    } finally {
      dispatch({ type: 'SET_OCR_LOADING', payload: false })
    }
  }
  
  // Skip OCR and go to next step
  const handleSkip = () => {
    dispatch({ type: 'NEXT_STEP' })
  }
  
  // Proceed to next step after OCR
  const handleNext = () => {
    dispatch({ type: 'NEXT_STEP' })
  }
  
  return (
    <>
      <CardHeader>
        <CardTitle className="text-right">העלאת חשבונית</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-right text-base mb-4">
          <p>צעד 1 מתוך 4: העלה קובץ PDF של החשבונית ואנו נחלץ את הנתונים באופן אוטומטי</p>
          <p className="text-sm mt-2 text-muted-foreground">אם אין ברשותך קובץ PDF, אתה יכול לדלג על שלב זה ולהזין את הנתונים באופן ידני</p>
        </div>
        
        <InvoiceDropZone onFileAccepted={handleInvoiceFile} />
        
        {state.pdfFile && (
          <div className="text-right">
            <p className="text-sm">קובץ: {state.pdfFile.name}</p>
          </div>
        )}
        
        {state.ocrLoading && <OcrSpinner />}
        
        {state.error && (
          <div className="text-red-600 text-right text-sm mt-2">{state.error}</div>
        )}
        
        <div className="flex justify-between mt-8">
          <Button variant="outline" onClick={handleSkip}>
            דלג
          </Button>
          
          <Button onClick={handleNext} disabled={state.ocrLoading}>
            המשך
          </Button>
        </div>
      </CardContent>
    </>
  )
} 