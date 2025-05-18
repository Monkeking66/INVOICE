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
        
        // Enhanced extraction of data from PDF
        if (!extractedText || extractedText.trim() === '') {
          throw new Error('לא ניתן היה לחלץ טקסט מקובץ ה-PDF')
        }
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
      const lines = extractedText.split('\n').map(line => line.trim())
      
      // Enhanced extraction with more patterns
      
      // Extract recipient ID (מספר עוסק/ח.פ/ת.ז)
      let recipientId = ""
      
      // First look for standalone 9-digit numbers on their own line - highest priority
      for (const line of lines) {
        // If a line contains ONLY a 9-digit number, it's very likely to be an ID
        if (/^\d{9}$/.test(line) && line !== "515222693") {
          recipientId = line;
          console.log("Found standalone 9-digit ID on dedicated line:", recipientId);
          break;
        }
      }
      
      // If not found as standalone line, try other approaches
      if (!recipientId) {
        // Try to extract from the full text
        const allNumbersInText = extractedText.match(/\b(\d{9})\b/g) || []
        if (allNumbersInText.length > 0) {
          // Filter out known issuer IDs
          const filteredNumbers = allNumbersInText.filter(num => num !== "515222693")
          if (filteredNumbers.length > 0) {
            // Take the first 9-digit number that's not the issuer's
            recipientId = filteredNumbers[0]
            console.log("Found recipient ID from full text:", recipientId)
          }
        }
      }
      
      // If still not found, try more specific methods
      if (!recipientId) {
        // Find the מספר עוסק/ח.פ/ת.ז line
        const idHeaderIndex = lines.findIndex(line => line.includes('מספר עוסק/ח.פ/ת.ז'))
        if (idHeaderIndex !== -1) {
          // Check next 8 lines for a standalone 8-9 digit number
          for (let i = idHeaderIndex + 1; i < idHeaderIndex + 8 && i < lines.length; i++) {
            const line = lines[i].trim()
            // If line contains only numbers and is 8-9 digits long, it's likely the ID
            if (/^\d{8,9}$/.test(line)) {
              recipientId = line
              console.log("Found recipient ID from line after header:", recipientId, "line:", line)
              break
            }
          }
        }
        
        // If not found with line-by-line approach, try regex patterns
        if (!recipientId) {
          // Try specific pattern for line after מספר עוסק header (more flexible pattern)
          const directMatch = extractedText.match(/מספר עוסק\/ח\.פ\/ת\.ז[:\s]*\r?\n\s*(\d{8,9})/m)
          if (directMatch && directMatch[1]) {
            recipientId = directMatch[1].trim()
            console.log("Found recipient ID with regex after header:", recipientId)
          } else {
            // If still not found, try some generic patterns but exclude issuer patterns
            const recipientIdPatterns = [
              /מספר עוסק\/ח\.פ\/ת\.ז[:\s]*([0-9]{8,})/,
              /ח\.פ\.?[:\s]*(?!515222693)([0-9]{8,})/, // Exclude known issuer ID
              /ת\.ז\.?[:\s]*([0-9]{8,})/
            ]
            
            for (const pattern of recipientIdPatterns) {
              const match = extractedText.match(pattern)
              if (match && match[1]) {
                recipientId = match[1].trim()
                console.log("Found recipient ID with generic pattern:", recipientId)
                break
              }
            }
          }
        }
      }
      
      // Print each line for debugging
      console.log("--- Lines from text ---");
      lines.forEach((line, i) => {
        if (line.trim()) {
          console.log(`Line ${i}: "${line}"`);
        }
      });
      console.log("Final recipient ID:", recipientId);
      
      // Invoice number - enhanced patterns
      let invoiceNumber = ""
      const invoiceNumberPatterns = [
        /(\d{4,})\s+רפסמ\s+סמ\s+תינובשח/,  // Handle RTL format like "10050 רפסמ סמ תינובשח"
        /חשבונית\s+מס\s+מספר\s*(\d+)/i,    // Direct format
        /(\d{4,}) רפסמ/,                    // Original pattern
        /מספר חשבונית[:\s]*(\d+)/i,
        /חשבונית מס[פר:\s]*(\d+)/i,
        /מספר[:\s]*(\d+)/i,
        /חשבונית[:\s]*(\d+)/i
      ]
      
      for (const pattern of invoiceNumberPatterns) {
        const match = extractedText.match(pattern)
        if (match && match[1]) {
          invoiceNumber = match[1].trim()
          break
        }
      }
      
      // Total amount including VAT - enhanced
      let totalWithVat = ""
      // First look specifically for ":כ"הס₪" pattern which typically appears at the bottom
      // This is most likely to be the final total with VAT
      const finalTotalMatch = extractedText.match(/:כ"הס₪?\s*([\d,.]+)/)
      if (finalTotalMatch && finalTotalMatch[1]) {
        totalWithVat = finalTotalMatch[1].replace(/,/g, '')
      } else {
        // Try other patterns, ordered by likelihood of being the final total
        const totalPatterns = [
          /סה"כ\s*לתשלום\s*[:₪]?\s*([\d,.]+)/i,  // "total to pay" - usually the final amount
          /סה"כ\s*כולל מע"מ\s*[:₪]?\s*([\d,.]+)/i, // "total including VAT"
          /סכום\s*לתשלום\s*[:₪]?\s*([\d,.]+)/i,   // "amount to pay"
          /לתשלום\s*[:₪]?\s*([\d,.]+)/i,           // "to pay"
          /סה"כ\s*[:₪]?\s*([\d,.]+)/i              // generic "total" - might be subtotal
        ]
        
        for (const pattern of totalPatterns) {
          const match = extractedText.match(pattern)
          if (match && match[1]) {
            totalWithVat = match[1].replace(/,/g, '')
            break
          }
        }
      }
      
      // Due date - enhanced with multiple formats
      let dueDate = null
      const dueDatePatterns = [
        /(\d{2}\/\d{2}\/\d{4}) לתשלום עד/,
        /תאריך לתשלום[:\s]*(\d{2}\/\d{2}\/\d{4})/i,
        /לתשלום עד[:\s]*(\d{2}\/\d{2}\/\d{4})/i,
        /תאריך פרעון[:\s]*(\d{2}\/\d{2}\/\d{4})/i,
        /תאריך לתשלום[:\s]*(\d{2}\.\d{2}\.\d{4})/i,
        /לתשלום עד[:\s]*(\d{2}\.\d{2}\.\d{4})/i
      ]
      
      for (const pattern of dueDatePatterns) {
        const match = extractedText.match(pattern)
        if (match && match[1]) {
          const dateStr = match[1].replace(/\./g, '/')
          const dateParts = dateStr.split('/')
          if (dateParts.length === 3) {
            dueDate = new CalendarDate(+dateParts[2], +dateParts[1], +dateParts[0])
            break
          }
        }
      }
      
      // Issue date - enhanced with multiple formats
      let issueDate = state.issueDate
      const issueDatePatterns = [
        /תאריך הנפקה[:\s]*(\d{2}\/\d{2}\/\d{4})/i,
        /תאריך[:\s]*(\d{2}\/\d{2}\/\d{4})/i,
        /תאריך הנפקה[:\s]*(\d{2}\.\d{2}\.\d{4})/i,
        /תאריך[:\s]*(\d{2}\.\d{2}\.\d{4})/i
      ]
      
      for (const pattern of issueDatePatterns) {
        const match = extractedText.match(pattern)
        if (match && match[1]) {
          const dateStr = match[1].replace(/\./g, '/')
          const dateParts = dateStr.split('/')
          if (dateParts.length === 3) {
            issueDate = new CalendarDate(+dateParts[2], +dateParts[1], +dateParts[0])
            break
          }
        }
      }
      
      // If issue date not found with patterns, try to find the first date in the document
      if (issueDate === state.issueDate) {
        const dateMatch = extractedText.match(/(\d{2}\/\d{2}\/\d{4})/)
        if (dateMatch) {
          const d = dateMatch[1].split('/')
          if (d.length === 3) issueDate = new CalendarDate(+d[2], +d[1], +d[0])
        }
      }
      
      // Description - enhanced
      let description = ""
      const descriptionPatterns = [
        /תיאור[:\s]*([\w\s]+)/,
        /פרטים[:\s]*([\w\s]+)/,
        /עבור[:\s]*([\w\s]+)/
      ]
      
      for (const pattern of descriptionPatterns) {
        const match = extractedText.match(pattern)
        if (match && match[1]) {
          description = match[1].trim()
          break
        }
      }
      
      // Recipient (לקוח/לכבוד) - enhanced
      let recipient = ""
      // Specifically look for the client name after "לכבוד:"
      const directClientMatch = extractedText.match(/לכבוד[:\s]+([^\n\r]+)/)
      if (directClientMatch && directClientMatch[1]) {
        recipient = directClientMatch[1].trim()
      } else {
        // Try other patterns if direct match fails
        const recipientPatterns = [
          /לקוח[:\s]+([^\n\r]+)/,
          /שם לקוח[:\s]+([^\n\r]+)/
        ]
        
        for (const pattern of recipientPatterns) {
          const match = extractedText.match(pattern)
          if (match && match[1]) {
            recipient = match[1].trim()
            break
          }
        }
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
      
      // Automatically advance to step 2 after successful extraction
      setTimeout(() => dispatch({ type: 'NEXT_STEP' }), 1000)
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