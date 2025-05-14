"use client"

import { useState, useEffect, useRef } from "react"
import { PageTransition } from "@/components/ui/page-transition"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar-rac"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Upload } from "lucide-react"
import { format } from "date-fns"
import { he } from "date-fns/locale"
import { supabase } from "@/lib/supabaseClient"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
import { InvoiceDropZone } from '@/components/ui/InvoiceDropZone'
import { toast } from '@/hooks/use-toast'
import dynamic from 'next/dynamic'
import type { DateValue } from "react-aria-components";
import { today, getLocalTimeZone, CalendarDate } from "@internationalized/date";
import { useState as useReactState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@radix-ui/react-icons"

const OcrSpinner = dynamic(() => import('@/components/ui/OcrSpinner'), { ssr: false, loading: () => <div className="text-center py-4">מזהה נתונים...</div> })

function formatDateValue(val: DateValue | null) {
  if (!val) return "";
  return new Intl.DateTimeFormat("he-IL", { dateStyle: "short" }).format(
    "toDate" in val ? val.toDate(getLocalTimeZone()) : new Date()
  );
}

export default function CreateInvoicePage() {
  const router = useRouter()
  const [clients, setClients] = useState<any[]>([])
  const [clientId, setClientId] = useState("")
  const [invoiceNumber, setInvoiceNumber] = useState("")
  const [amount, setAmount] = useState("")
  const [dueDate, setDueDate] = useState<DateValue | null>(null)
  const [description, setDescription] = useState("")
  const [paymentTerms, setPaymentTerms] = useState("")
  const [reminder1, setReminder1] = useState("")
  const [reminder2, setReminder2] = useState("")
  const [reminder3, setReminder3] = useState("")
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [loading, setLoading] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [clientName, setClientName] = useState("")
  const [showSuggestions, setShowSuggestions] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const [ocrLoading, setOcrLoading] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState("")
  const [issueDate, setIssueDate] = useState<DateValue | null>(today(getLocalTimeZone()))
  const [issueDatePopoverOpen, setIssueDatePopoverOpen] = useReactState(false)
  const [dueDatePopoverOpen, setDueDatePopoverOpen] = useReactState(false)
  const [recipient, setRecipient] = useState("")
  const [recipientId, setRecipientId] = useState("")
  const [totalWithVat, setTotalWithVat] = useState("")
  const [payableAmount, setPayableAmount] = useState("")
  const [items, setItems] = useState<{ sku: string; desc: string; qty: string }[]>([])

  // Fetch clients on mount
  useEffect(() => {
    supabase.from("clients").select("id, name").then(({ data }) => {
      if (data) setClients(data)
    })
  }, [])

  // Handle PDF upload
  const handlePdfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setPdfFile(e.target.files[0])
    }
  }

  // Extraction logic
  const handleInvoiceFile = async (file: File) => {
    setOcrLoading(true)
    let extractedText = ''
    try {
      console.log('===> Start handleInvoiceFile, file:', file)
      if (file.type === 'application/pdf') {
        console.log('===> PDF file detected, uploading to /api/pdf-extract...')
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/pdf-extract', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'שגיאה בחילוץ PDF');
        extractedText = data.text;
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
      // ניקוי שורות ריקות ורווחים
      const lines = extractedText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
      // חילוץ חכם של מספר עוסק/ח.פ/ת.ז של המקבל
      let recipientId = "";
      let idLineIdx = lines.findIndex(line => line.includes('מספר עוסק/ח.פ/ת.ז'));
      if (idLineIdx !== -1) {
        for (let i = idLineIdx + 1; i < idLineIdx + 7 && i < lines.length; i++) {
          const line = lines[i].trim();
          if (/^[0-9]{6,}$/.test(line)) {
            recipientId = line;
            break;
          }
        }
      }
      // fallback: חפש 'מספר עוסק/ח.פ/ת.ז' בכל המסמך
      if (!recipientId) {
        const recipientIdMatch = extractedText.match(/מספר עוסק\/ח\.פ\/ת\.ז[:\s]*([0-9]+)/);
        if (recipientIdMatch) recipientId = recipientIdMatch[1].trim();
      }
      // fallback נוסף: המספר הראשון אחרי 'ח.פ' או 'עוסק מורשה'
      if (!recipientId) {
        const idMatch = extractedText.match(/(?:ח\.פ|עוסק מורשה)[^\d]*(\d{5,})/);
        if (idMatch) recipientId = idMatch[1].trim();
      }
      setRecipientId(recipientId);
      // מספר חשבונית
      const invoiceNumberMatch = extractedText.match(/(\d{4,}) רפסמ/)
      if (invoiceNumberMatch) setInvoiceNumber(invoiceNumberMatch[1].trim())
      // סכום כולל מע"מ (סה"כ)
      const grandTotalMatch = extractedText.match(/:כ"הס₪?\s*([\d,.]+)/)
      if (grandTotalMatch) setTotalWithVat(grandTotalMatch[1].replace(/,/g, ''))
      // תאריך לתשלום עד
      const dueDateMatch = extractedText.match(/(\d{2}\/\d{2}\/\d{4}) לתשלום עד/)
      if (dueDateMatch) {
        const d = dueDateMatch[1].split('/')
        if (d.length === 3) setDueDate(new CalendarDate(+d[2], +d[1], +d[0]))
      }
      // תאריך הנפקה (ראשון שמופיע)
      const dateMatch = extractedText.match(/(\d{2}\/\d{2}\/\d{4})/)
      if (dateMatch) {
        const d = dateMatch[1].split('/')
        if (d.length === 3) setIssueDate(new CalendarDate(+d[2], +d[1], +d[0]))
      }
      // תיאור כללי
      const descMatch = extractedText.match(/תיאור[:\s]*([\w\s]+)/)
      if (descMatch) setDescription(descMatch[1].trim())
      // לכבוד
      const recipientMatch = extractedText.match(/לכבוד[:\s]*([^\n]+)/)
      if (recipientMatch) setRecipient(recipientMatch[1].trim())
      // שם לקוח (אם לא נמצא לכבוד)
      if (!recipient) {
        const clientMatch = extractedText.match(/לקוח[:\s]*([\w\s]+)/)
        if (clientMatch) setRecipient(clientMatch[1].trim())
      }
      toast({ title: 'השדות מולאו אוטומטית—בדוק וערוך במידת הצורך' })
    } catch (err: any) {
      console.error('===> handleInvoiceFile ERROR:', err)
      setError('שגיאה בזיהוי הנתונים מהקובץ: ' + (err?.message || err))
    } finally {
      setOcrLoading(false)
    }
  }

  // Save invoice to Supabase
  const saveInvoice = async (action: "draft" | "send") => {
    setError("")
    setSuccess("")
    setLoading(true)
    // Validation: require all mandatory fields
    if (!amount || isNaN(Number(amount))) {
      setError("יש להזין סכום תקין לחשבונית.")
      setLoading(false)
      return
    }
    if (!issueDate) {
      setError("יש לבחור תאריך הנפקה לחשבונית.")
      setLoading(false)
      return
    }
    if (!dueDate) {
      setError("יש לבחור תאריך לתשלום.")
      setLoading(false)
      return
    }
    let usedClientId = clientId
    if (!usedClientId && clientName.trim()) {
      try {
        const { data: userData } = await supabase.auth.getUser()
        const userId = userData?.user?.id
        if (!userId) {
          setError("משתמש לא מחובר. לא ניתן ליצור לקוח חדש.")
          setLoading(false)
          return
        }
        const { data: newClient, error: insertError } = await supabase
          .from("clients")
          .insert([{ name: clientName.trim(), user_id: userId }])
          .select()
          .single()
        if (insertError) throw insertError
        usedClientId = newClient.id
        setClients(prev => [...prev, newClient])
      } catch (err: any) {
        setError("שגיאה ביצירת לקוח חדש: " + (err?.message || ""))
        setLoading(false)
        return
      }
    }
    if (!usedClientId) {
      setError("יש לבחור או להקליד שם לקוח.")
      setLoading(false)
      return
    }
    let pdfUrl = null
    if (pdfFile) {
      const { data: uploadData, error: uploadError } = await supabase.storage.from("invoices").upload(`pdfs/${Date.now()}_${pdfFile.name}`, pdfFile)
      if (uploadError) {
        setError("שגיאה בהעלאת קובץ: " + uploadError.message)
        setLoading(false)
        return
      }
      pdfUrl = uploadData?.path
    }
    const { data: userData } = await supabase.auth.getUser()
    const userId = userData?.user?.id
    if (!userId) {
      setError("משתמש לא מחובר")
      setLoading(false)
      return
    }
    // Allowed status values: 'open', 'paid', 'overdue'
    // Always use 'open' for new invoices
    let status = "open"
    const { error: insertError } = await supabase.from("invoices").insert([
      {
        user_id: userId || null,
        client_id: usedClientId || null,
        number: invoiceNumber,
        amount: parseFloat(amount),
        issue_date: issueDate && "toDate" in issueDate ? issueDate.toDate(getLocalTimeZone()).toISOString() : null,
        due_date: dueDate && "toDate" in dueDate ? dueDate.toDate(getLocalTimeZone()).toISOString() : null,
        description,
        status,
        pdf_url: pdfUrl,
        payment_terms: paymentTerms,
        reminder1_days: reminder1,
        reminder2_days: reminder2,
        reminder3_days: reminder3,
        payment_method: paymentMethod,
        created_at: new Date().toISOString(),
      }
    ])
    if (insertError) {
      setError("שגיאה בשמירת החשבונית: " + insertError.message)
      setLoading(false)
      return
    }
    setSuccess("החשבונית נשמרה בהצלחה!")
    setLoading(false)
    setTimeout(() => router.push("/invoices"), 1200)
  }

  // Dynamic reminder options
  const getReminderOptions = (max: number) => {
    return Array.from({ length: max }, (_, i) => i + 1)
  }
  const reminder1Max = 7
  const reminder2Max = reminder1 ? Math.max(1, Number(reminder1) - 1) : 7
  const reminder3Max = reminder2 ? Math.max(1, Number(reminder2) - 1) : (reminder1 ? Math.max(1, Number(reminder1) - 1) : 7)

  return (
    <PageTransition>
      <div className="space-y-6 pb-16" dir="rtl">
        <h1 className="page-heading">חשבונית חדשה</h1>
        <div className="grid lg:grid-cols-2 gap-6 flex-row-reverse">
          {/* Invoice Details Column (right on RTL) */}
          <div className="space-y-6 flex-1 min-h-[500px] w-full">
            <Card className="flex-1 min-h-[500px] w-full">
              <CardHeader>
                <CardTitle className="text-right">פרטי חשבונית</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="client" className="text-right block">לכבוד</Label>
                  <div className="relative">
                    <Input
                      id="client"
                      ref={inputRef}
                      value={recipient}
                      onChange={e => {
                        setRecipient(e.target.value)
                        setClientName(e.target.value)
                        setShowSuggestions(true)
                        setClientId("")
                      }}
                      onFocus={() => setShowSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                      placeholder="הקלד שם לקוח..."
                      className="text-right"
                      autoComplete="off"
                      dir="rtl"
                    />
                    {showSuggestions && recipient && (
                      <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-40 overflow-y-auto text-right">
                        {clients.filter(c => c.name.includes(recipient)).length === 0 ? (
                          <div className="p-2 text-gray-400">לא נמצאו לקוחות</div>
                        ) : (
                          clients.filter(c => c.name.includes(recipient)).map(client => (
                            <div
                              key={client.id}
                              className="p-2 hover:bg-primary/10 cursor-pointer"
                              onMouseDown={() => {
                                setRecipient(client.name)
                                setClientName(client.name)
                                setClientId(client.id)
                                setShowSuggestions(false)
                              }}
                            >
                              {client.name}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="recipient-id" className="text-right block">עוסק/ח.פ/ת.ז</Label>
                  <Input
                    id="recipient-id"
                    value={recipientId}
                    onChange={e => setRecipientId(e.target.value)}
                    placeholder="מספר עוסק/ח.פ/ת.ז..."
                    className="text-right"
                    dir="rtl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invoice-number" className="text-right block">מספר חשבונית</Label>
                  <Input 
                    id="invoice-number" 
                    value={invoiceNumber} 
                    onChange={e => setInvoiceNumber(e.target.value)} 
                    placeholder="1001" 
                    className="text-right" 
                    dir="rtl" 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amount" className="text-right block">סכום כולל מע"מ</Label>
                  <Input
                    id="amount"
                    type="number"
                    value={totalWithVat}
                    onChange={e => setTotalWithVat(e.target.value)}
                    placeholder="0.00"
                    className="text-right"
                  />
                </div>
                <div className="flex flex-row gap-4">
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="issue-date" className="text-right block">תאריך הנפקה</Label>
                    <Popover open={issueDatePopoverOpen} onOpenChange={setIssueDatePopoverOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full flex flex-row-reverse justify-between text-right rounded-lg border border-input bg-background px-3 py-2 text-base font-normal placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                        >
                          {issueDate ? (
                            formatDateValue(issueDate)
                          ) : (
                            <span className="text-muted-foreground">בחר תאריך</span>
                          )}
                          <CalendarIcon className="ml-0 mr-2 h-5 w-5" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="min-w-[360px] w-full max-w-[420px] p-0 flex justify-center">
                        <Calendar
                          value={issueDate}
                          onChange={d => { setIssueDate(d); setIssueDatePopoverOpen(false); }}
                          className="rounded-2xl border bg-background p-4 shadow-lg w-full text-base"
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="due-date" className="text-right block">תאריך לתשלום</Label>
                    <Popover open={dueDatePopoverOpen} onOpenChange={setDueDatePopoverOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full flex flex-row-reverse justify-between text-right rounded-lg border border-input bg-background px-3 py-2 text-base font-normal placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                        >
                          {dueDate ? (
                            formatDateValue(dueDate)
                          ) : (
                            <span className="text-muted-foreground">בחר תאריך</span>
                          )}
                          <CalendarIcon className="ml-0 mr-2 h-5 w-5" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="min-w-[360px] w-full max-w-[420px] p-0 flex justify-center">
                        <Calendar
                          value={dueDate}
                          onChange={d => { setDueDate(d); setDueDatePopoverOpen(false); }}
                          className="rounded-2xl border bg-background p-4 shadow-lg w-full text-base"
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description" className="text-right block">תיאור</Label>
                  <Textarea 
                    id="description" 
                    value={description} 
                    onChange={e => setDescription(e.target.value)} 
                    placeholder="פירוט השירותים..." 
                    rows={4} 
                    className="text-right" 
                    dir="rtl" 
                  />
                </div>
              </CardContent>
            </Card>
          </div>
          {/* Payment Terms Column (left on RTL) */}
          <div className="space-y-6 flex-1 min-h-[500px] w-full">
            <Card className="flex-1 min-h-[500px] w-full">
              <CardHeader>
                <CardTitle className="text-right">תנאי תשלום</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-right block">תזכורות (עד 3)</Label>
                  <div className="flex flex-col gap-2">
                    <div className="flex-1">
                      <Select value={reminder1} onValueChange={value => { setReminder1(value); setReminder2(""); setReminder3(""); }} dir="rtl">
                        <SelectTrigger className="text-right"><SelectValue placeholder="תזכורת ראשונה (לא חובה)" /></SelectTrigger>
                        <SelectContent>
                          {getReminderOptions(reminder1Max).map(day => (
                            <SelectItem key={day} value={String(day)} className="text-right">
                              {day === 1 ? "יום לפני" : `${day} ימים לפני`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex-1">
                      <Select value={reminder2} onValueChange={value => { setReminder2(value); setReminder3(""); }} dir="rtl" disabled={!reminder1}>
                        <SelectTrigger className="text-right"><SelectValue placeholder="תזכורת שניה (לא חובה)" /></SelectTrigger>
                        <SelectContent>
                          {reminder1 && getReminderOptions(reminder2Max).map(day => (
                            <SelectItem key={day} value={String(day)} className="text-right">
                              {day === 1 ? "יום לפני" : `${day} ימים לפני`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex-1">
                      <Select value={reminder3} onValueChange={setReminder3} dir="rtl" disabled={!reminder2}>
                        <SelectTrigger className="text-right"><SelectValue placeholder="תזכורת שלישית (לא חובה)" /></SelectTrigger>
                        <SelectContent>
                          {reminder2 && getReminderOptions(reminder3Max).map(day => (
                            <SelectItem key={day} value={String(day)} className="text-right">
                              {day === 1 ? "יום לפני" : `${day} ימים לפני`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="payment-method" className="text-right block">אופן תשלום</Label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod} dir="rtl">
                    <SelectTrigger id="payment-method" className="text-right">
                      <SelectValue placeholder="בחר אופן תשלום" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank_transfer" className="text-right">העברה בנקאית</SelectItem>
                      <SelectItem value="credit_card" className="text-right">אשראי</SelectItem>
                      <SelectItem value="cash" className="text-right">מזומן</SelectItem>
                      <SelectItem value="check" className="text-right">צ׳ק</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <InvoiceDropZone onFileAccepted={file => { setPdfFile(file); handleInvoiceFile(file) }} />
                  {pdfFile && <span className="text-xs block text-right">{pdfFile.name}</span>}
                  {ocrLoading && <OcrSpinner />}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        {/* Sticky Footer */}
        <div className="fixed bottom-0 right-0 left-0 lg:right-64 p-4 bg-background border-t z-50">
          <div className="container mx-auto flex flex-col md:flex-row-reverse justify-between items-center gap-2 md:gap-0">
            <Button variant="outline" onClick={() => saveInvoice('send')} disabled={loading}>
              {loading ? "שומר..." : "שמור כטיוטה"}
            </Button>
            <div className="flex gap-2">
              <Button onClick={() => saveInvoice('send')} disabled={loading}>
                {loading ? "שולח..." : "שלח חשבונית"}
              </Button>
            </div>
          </div>
          {error && <div className="text-red-600 text-sm text-center mt-2">{error}</div>}
          {success && <div className="text-green-600 text-sm text-center mt-2">{success}</div>}
        </div>
      </div>
    </PageTransition>
  )
}