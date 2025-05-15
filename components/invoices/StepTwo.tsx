import React, { useState, useRef, useEffect } from 'react'
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useInvoiceCreation } from './InvoiceCreationContext'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar-rac'
import { CalendarIcon } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { DateValue } from 'react-aria-components'

// Helper function to format date
function formatDateValue(val: DateValue | null) {
  if (!val) return ""
  return new Intl.DateTimeFormat("he-IL", { dateStyle: "short" }).format(
    "toDate" in val ? val.toDate('Etc/UTC') : new Date()
  )
}

export function StepTwo() {
  const { state, dispatch } = useInvoiceCreation()
  const [clients, setClients] = useState<any[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [issueDatePopoverOpen, setIssueDatePopoverOpen] = useState(false)
  const [dueDatePopoverOpen, setDueDatePopoverOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  
  // Fetch clients on mount
  useEffect(() => {
    supabase.from("clients").select("id, name").then(({ data }) => {
      if (data) setClients(data)
    })
  }, [])
  
  // Handler functions
  const handlePrevStep = () => {
    dispatch({ type: 'PREV_STEP' })
  }
  
  const handleNextStep = () => {
    // Validate required fields
    if (!state.recipient.trim()) {
      dispatch({ type: 'SET_ERROR', payload: 'יש להזין שם לקוח' })
      return
    }
    
    if (!state.totalWithVat || isNaN(Number(state.totalWithVat))) {
      dispatch({ type: 'SET_ERROR', payload: 'יש להזין סכום תקין לחשבונית' })
      return
    }
    
    if (!state.issueDate) {
      dispatch({ type: 'SET_ERROR', payload: 'יש לבחור תאריך הנפקה לחשבונית' })
      return
    }
    
    // Validate at least one contact method is provided
    if (!state.phone && !state.email) {
      dispatch({ type: 'SET_ERROR', payload: 'יש להזין לפחות מספר טלפון או אימייל' })
      return
    }
    
    // Validate email format if provided
    if (state.email && !state.email.includes('@')) {
      dispatch({ type: 'SET_ERROR', payload: 'יש להזין כתובת אימייל תקנית' })
      return
    }
    
    // Proceed to next step
    dispatch({ type: 'NEXT_STEP' })
  }
  
  // Update handlers
  const handleRecipientChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    dispatch({ 
      type: 'SET_INVOICE_DETAILS', 
      payload: { recipient: value, clientId: '' } 
    })
    setShowSuggestions(true)
  }
  
  const handleSelectClient = (clientId: string, clientName: string) => {
    dispatch({ 
      type: 'SET_INVOICE_DETAILS', 
      payload: { recipient: clientName, clientId } 
    })
    setShowSuggestions(false)
  }
  
  const handleInputChange = (field: keyof typeof state, value: string) => {
    dispatch({ 
      type: 'SET_INVOICE_DETAILS', 
      payload: { [field]: value } 
    })
  }
  
  const handleDateChange = (field: 'issueDate' | 'dueDate', value: DateValue | null) => {
    dispatch({ 
      type: 'SET_INVOICE_DETAILS', 
      payload: { [field]: value } 
    })
    
    if (field === 'issueDate') {
      setIssueDatePopoverOpen(false)
    } else {
      setDueDatePopoverOpen(false)
    }
  }
  
  return (
    <>
      <CardHeader>
        <CardTitle className="text-right">פרטי חשבונית</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-right text-base mb-4">
          <p>צעד 2 מתוך 4: הזן את פרטי החשבונית</p>
        </div>
        
        {/* Contact Info Fields - Phone and Email */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-md border-gray-200 bg-gray-50">
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-right block">מספר טלפון</Label>
            <Input
              id="phone"
              value={state.phone || ''}
              onChange={(e) => handleInputChange('phone', e.target.value)}
              placeholder="מספר טלפון לשליחת תזכורות..."
              className="text-right"
              dir="rtl"
              type="tel"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="email" className="text-right block">אימייל</Label>
            <Input
              id="email"
              value={state.email || ''}
              onChange={(e) => handleInputChange('email', e.target.value)}
              placeholder="כתובת מייל לשליחת תזכורות..."
              className="text-right"
              dir="rtl"
              type="email"
            />
          </div>
          <div className="col-span-1 md:col-span-2 text-xs text-muted-foreground text-right">
            * יש להזין לפחות מספר טלפון או כתובת אימייל לצורך שליחת תזכורות
          </div>
        </div>
        
        {/* Recipient Field (Client) */}
        <div className="space-y-2">
          <Label htmlFor="recipient" className="text-right block">לכבוד</Label>
          <div className="relative">
            <Input
              id="recipient"
              ref={inputRef}
              value={state.recipient}
              onChange={handleRecipientChange}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              placeholder="הקלד שם לקוח..."
              className="text-right"
              autoComplete="off"
              dir="rtl"
            />
            {showSuggestions && state.recipient && (
              <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-40 overflow-y-auto text-right">
                {clients.filter(c => c.name.includes(state.recipient)).length === 0 ? (
                  <div className="p-2 text-gray-400">לא נמצאו לקוחות</div>
                ) : (
                  clients.filter(c => c.name.includes(state.recipient)).map(client => (
                    <div
                      key={client.id}
                      className="p-2 hover:bg-primary/10 cursor-pointer"
                      onMouseDown={() => handleSelectClient(client.id, client.name)}
                    >
                      {client.name}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
        
        {/* Recipient ID Field */}
        <div className="space-y-2">
          <Label htmlFor="recipient-id" className="text-right block">עוסק/ח.פ/ת.ז</Label>
          <Input
            id="recipient-id"
            value={state.recipientId}
            onChange={(e) => handleInputChange('recipientId', e.target.value)}
            placeholder="מספר עוסק/ח.פ/ת.ז..."
            className="text-right"
            dir="rtl"
          />
        </div>
        
        {/* Invoice Number Field */}
        <div className="space-y-2">
          <Label htmlFor="invoice-number" className="text-right block">מספר חשבונית</Label>
          <Input
            id="invoice-number"
            value={state.invoiceNumber}
            onChange={(e) => handleInputChange('invoiceNumber', e.target.value)}
            placeholder="1001"
            className="text-right"
            dir="rtl"
          />
        </div>
        
        {/* Amount Field */}
        <div className="space-y-2">
          <Label htmlFor="amount" className="text-right block">סכום כולל מע"מ</Label>
          <Input
            id="amount"
            type="number"
            value={state.totalWithVat}
            onChange={(e) => handleInputChange('totalWithVat', e.target.value)}
            placeholder="0.00"
            className="text-right"
          />
        </div>
        
        {/* Date Fields - Issue Date and Due Date */}
        <div className="flex flex-row gap-4">
          {/* Issue Date */}
          <div className="flex-1 space-y-1">
            <Label htmlFor="issue-date" className="text-right block">תאריך הנפקה</Label>
            <Popover open={issueDatePopoverOpen} onOpenChange={setIssueDatePopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full flex flex-row-reverse justify-between text-right rounded-lg border border-input bg-background px-3 py-2 text-base font-normal placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  {state.issueDate ? (
                    formatDateValue(state.issueDate)
                  ) : (
                    <span className="text-muted-foreground">בחר תאריך</span>
                  )}
                  <CalendarIcon className="ml-0 mr-2 h-5 w-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="min-w-[360px] w-full max-w-[420px] p-0 flex justify-center">
                <Calendar
                  value={state.issueDate}
                  onChange={(d) => handleDateChange('issueDate', d)}
                  className="rounded-2xl border bg-background p-4 shadow-lg w-full text-base"
                />
              </PopoverContent>
            </Popover>
          </div>
          
          {/* Due Date */}
          <div className="flex-1 space-y-1">
            <Label htmlFor="due-date" className="text-right block">תאריך לתשלום</Label>
            <Popover open={dueDatePopoverOpen} onOpenChange={setDueDatePopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full flex flex-row-reverse justify-between text-right rounded-lg border border-input bg-background px-3 py-2 text-base font-normal placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  {state.dueDate ? (
                    formatDateValue(state.dueDate)
                  ) : (
                    <span className="text-muted-foreground">בחר תאריך</span>
                  )}
                  <CalendarIcon className="ml-0 mr-2 h-5 w-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="min-w-[360px] w-full max-w-[420px] p-0 flex justify-center">
                <Calendar
                  value={state.dueDate}
                  onChange={(d) => handleDateChange('dueDate', d)}
                  className="rounded-2xl border bg-background p-4 shadow-lg w-full text-base"
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
        
        {/* Error Message */}
        {state.error && (
          <div className="text-red-600 text-right text-sm mt-2">{state.error}</div>
        )}
        
        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8">
          <Button variant="outline" onClick={handlePrevStep}>
            חזור
          </Button>
          
          <Button onClick={handleNextStep}>
            המשך
          </Button>
        </div>
      </CardContent>
    </>
  )
} 