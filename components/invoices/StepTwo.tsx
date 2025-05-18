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
import { toast } from '@/hooks/use-toast'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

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
  const [validationErrors, setValidationErrors] = useState<{[key: string]: string}>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  
  // Add state for duplicate invoice alert
  const [showDuplicateAlert, setShowDuplicateAlert] = useState(false)
  const [duplicateInvoiceNumber, setDuplicateInvoiceNumber] = useState("")
  
  // Fetch clients on mount
  useEffect(() => {
    supabase.from("clients").select("id, name, phone, email, business_id").then(({ data }) => {
      if (data) setClients(data)
    })
  }, [])
  
  // Add useEffect to watch for changes to recipientId
  useEffect(() => {
    if (state.recipientId) {
      findClientByBusinessId(state.recipientId);
    }
  }, [state.recipientId]);
  
  // Validation function
  const validateField = (field: string, value: any): string => {
    switch (field) {
      case 'recipient':
        return !value.trim() ? 'שם לקוח הוא שדה חובה' : '';
      case 'phone':
        if (!value && !state.email) return 'יש להזין לפחות טלפון או אימייל';
        if (value && !/^(05\d{8}|0\d{8})$/.test(value)) return 'מספר טלפון לא תקין';
        return '';
      case 'email':
        if (!value && !state.phone) return 'יש להזין לפחות טלפון או אימייל';
        if (value && !value.includes('@')) return 'כתובת אימייל לא תקנית';
        return '';
      case 'totalWithVat':
        return !value || isNaN(Number(value)) ? 'יש להזין סכום תקין' : '';
      case 'issueDate':
        return !value ? 'תאריך הנפקה הוא שדה חובה' : '';
      default:
        return '';
    }
  }
  
  // Handler functions
  const handlePrevStep = () => {
    dispatch({ type: 'PREV_STEP' })
  }
  
  const handleNextStep = async () => {
    setIsSubmitting(true);
    
    // Validate all fields
    const errors: {[key: string]: string} = {
      recipient: validateField('recipient', state.recipient),
      phone: validateField('phone', state.phone),
      email: validateField('email', state.email),
      totalWithVat: validateField('totalWithVat', state.totalWithVat),
      issueDate: validateField('issueDate', state.issueDate),
    };
    
    setValidationErrors(errors);
    
    // Check if there are any errors
    const hasErrors = Object.values(errors).some(error => error !== '');
    if (hasErrors) {
      dispatch({ type: 'SET_ERROR', payload: 'יש לתקן את השגיאות בטופס' });
      setIsSubmitting(false);
      return;
    }
    
    // Check for duplicate invoice number if an invoice number was provided
    if (state.invoiceNumber) {
      try {
        // Get current user
        const { data: userData } = await supabase.auth.getUser()
        const userId = userData?.user?.id
        
        if (userId) {
          const { data: existingInvoices, error: checkError } = await supabase
            .from("invoices")
            .select("id, number")
            .eq("user_id", userId)
            .eq("number", state.invoiceNumber)
            .limit(1)
          
          if (checkError) {
            console.error("Error checking for duplicate invoice:", checkError)
          } else if (existingInvoices && existingInvoices.length > 0) {
            // Found a duplicate invoice number - show dialog instead of toast
            setDuplicateInvoiceNumber(state.invoiceNumber);
            setShowDuplicateAlert(true);
            setIsSubmitting(false);
            return; // Wait for user decision via alert dialog
          }
        }
      } catch (err) {
        console.error("Error checking for duplicate invoice:", err)
        // Continue despite the error to not block the user
      }
    }
    
    // Proceed to next step
    setTimeout(() => {
      dispatch({ type: 'NEXT_STEP' });
      setIsSubmitting(false);
    }, 600);
  }
  
  // Handle alert dialog actions
  const handleContinueWithDuplicate = () => {
    setShowDuplicateAlert(false);
    dispatch({ type: 'NEXT_STEP' });
  }
  
  const handleCancelDuplicate = () => {
    setShowDuplicateAlert(false);
  }
  
  // Field validation on change
  const validateOnChange = (field: string, value: any) => {
    const error = validateField(field, value);
    setValidationErrors(prev => ({
      ...prev,
      [field]: error
    }));
    return error === '';
  }
  
  // Update handlers
  const handleRecipientChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    dispatch({ 
      type: 'SET_INVOICE_DETAILS', 
      payload: { recipient: value, clientId: '' } 
    })
    setShowSuggestions(true)
    validateOnChange('recipient', value);
  }
  
  const handleSelectClient = (client: any) => {
    dispatch({ 
      type: 'SET_INVOICE_DETAILS', 
      payload: { 
        recipient: client.name, 
        clientId: client.id,
        phone: client.phone || state.phone,
        email: client.email || state.email,
        recipientId: client.business_id || state.recipientId
      } 
    })
    setShowSuggestions(false)
    
    // Validate updated fields
    validateOnChange('recipient', client.name);
    validateOnChange('phone', client.phone || state.phone);
    validateOnChange('email', client.email || state.email);
  }
  
  // New function to find client by business ID
  const findClientByBusinessId = async (businessId: string) => {
    if (!businessId) return;
    
    try {
      console.log("Looking for client with business ID:", businessId);
      
      const { data, error } = await supabase
        .from("clients")
        .select("id, name, phone, email, business_id")
        .eq("business_id", businessId)
        .limit(1);
      
      if (error) {
        console.error("Error finding client by business ID:", error);
        return;
      }
      
      if (data && data.length > 0) {
        const client = data[0];
        console.log("Found existing client by business ID:", client);
        
        // Update form with existing client data
        dispatch({ 
          type: 'SET_INVOICE_DETAILS', 
          payload: { 
            recipient: client.name, 
            clientId: client.id,
            phone: client.phone || state.phone,
            email: client.email || state.email,
            recipientId: client.business_id
          } 
        });
        
        // Show a success message
        toast({
          title: "לקוח קיים נמצא",
          description: `נמצא לקוח בשם "${client.name}" עם מספר העוסק שהזנת`,
          variant: "default"
        });
        
        // Validate updated fields
        validateOnChange('recipient', client.name);
        validateOnChange('phone', client.phone || state.phone);
        validateOnChange('email', client.email || state.email);
      }
    } catch (err) {
      console.error("Error in findClientByBusinessId:", err);
    }
  };
  
  const handleInputChange = (field: keyof typeof state, value: string) => {
    dispatch({ 
      type: 'SET_INVOICE_DETAILS', 
      payload: { [field]: value } 
    })
    validateOnChange(field, value);
    
    // If business ID is changed and has 9 digits (valid Israeli ID), look for existing client
    if (field === 'recipientId' && value.length === 9 && /^\d+$/.test(value)) {
      findClientByBusinessId(value);
    }
  }
  
  const handleDateChange = (field: 'issueDate' | 'dueDate', value: DateValue | null) => {
    dispatch({ 
      type: 'SET_INVOICE_DETAILS', 
      payload: { [field]: value } 
    })
    
    validateOnChange(field, value);
    
    if (field === 'issueDate') {
      setIssueDatePopoverOpen(false)
    } else {
      setDueDatePopoverOpen(false)
    }
  }
  
  return (
    <>
      <CardContent className="p-6">
        <h3 className="text-xl font-semibold mb-4 text-right">פרטי חשבונית</h3>
        <p className="text-muted-foreground mb-6 text-right">
          צעד 2 מתוך 4: הזן את פרטי החשבונית
        </p>
        
        <div className="space-y-6">
          {/* Contact Information */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-right block">מספר טלפון</Label>
              <Input
                id="phone"
                value={state.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="05X-XXXXXXX"
                className={`text-right ${validationErrors.phone ? 'border-destructive focus:ring-destructive' : ''}`}
                dir="rtl"
              />
              {validationErrors.phone && (
                <p className="text-destructive text-xs mt-1 text-right">
                  {validationErrors.phone}
                </p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email" className="text-right block">אימייל</Label>
              <Input
                id="email"
                value={state.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="example@domain.com"
                className={`text-right ${validationErrors.email ? 'border-destructive focus:ring-destructive' : ''}`}
                dir="rtl"
              />
              {validationErrors.email && (
                <p className="text-destructive text-xs mt-1 text-right">
                  {validationErrors.email}
                </p>
              )}
            </div>
          </div>
          
          {/* Client Selection - Enhanced */}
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
                className={`text-right ${validationErrors.recipient ? 'border-destructive focus:ring-destructive' : ''}`}
                autoComplete="off"
                dir="rtl"
              />
              {validationErrors.recipient && (
                <p className="text-destructive text-xs mt-1 text-right">
                  {validationErrors.recipient}
                </p>
              )}
              {showSuggestions && (
                <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto text-right">
                  {clients.length === 0 ? (
                    <div className="p-3 text-gray-400 text-center">טוען לקוחות...</div>
                  ) : clients.filter(c => c.name.toLowerCase().includes(state.recipient.toLowerCase())).length === 0 ? (
                    <div className="p-3 text-gray-400 text-center">לא נמצאו לקוחות</div>
                  ) : (
                    clients
                      .filter(c => c.name.toLowerCase().includes(state.recipient.toLowerCase()))
                      .map(client => (
                        <div
                          key={client.id}
                          className="p-3 hover:bg-primary/10 cursor-pointer transition-colors"
                          onMouseDown={() => handleSelectClient(client)}
                        >
                          <div className="font-medium">{client.name}</div>
                          {(client.phone || client.email) && (
                            <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3 mt-1">
                              {client.phone && <span>{client.phone}</span>}
                              {client.email && <span>{client.email}</span>}
                            </div>
                          )}
                        </div>
                      ))
                  )}
                </div>
              )}
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="recipientId" className="text-right block">עוסק/ח.פ/ת.ז</Label>
            <Input
              id="recipientId"
              value={state.recipientId}
              onChange={(e) => handleInputChange('recipientId', e.target.value)}
              placeholder="מספר עוסק/ח.פ/ת.ז"
              className="text-right"
              dir="rtl"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="invoiceNumber" className="text-right block">מספר חשבונית</Label>
            <Input
              id="invoiceNumber"
              value={state.invoiceNumber}
              onChange={(e) => handleInputChange('invoiceNumber', e.target.value)}
              placeholder="מספר חשבונית"
              className="text-right"
              dir="rtl"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="totalWithVat" className="text-right block">סכום כולל מע"מ</Label>
            <Input
              id="totalWithVat"
              type="number"
              value={state.totalWithVat}
              onChange={(e) => handleInputChange('totalWithVat', e.target.value)}
              placeholder="0.00"
              className={`text-right ${validationErrors.totalWithVat ? 'border-destructive focus:ring-destructive' : ''}`}
              dir="rtl"
            />
            {validationErrors.totalWithVat && (
              <p className="text-destructive text-xs mt-1 text-right">
                {validationErrors.totalWithVat}
              </p>
            )}
          </div>
          
          <div className="grid md:grid-cols-2 gap-4">
            {/* Issue Date */}
            <div className="flex-1 space-y-1">
              <Label htmlFor="issue-date" className="text-right block">תאריך הנפקה</Label>
              <Popover open={issueDatePopoverOpen} onOpenChange={setIssueDatePopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={`w-full flex flex-row-reverse justify-between text-right rounded-lg border ${validationErrors.issueDate ? 'border-destructive' : 'border-input'} bg-background px-3 py-2 text-base font-normal placeholder:text-muted-foreground focus:outline-none focus:ring-2 ${validationErrors.issueDate ? 'focus:ring-destructive' : 'focus:ring-ring'} focus:ring-offset-2`}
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
              {validationErrors.issueDate && (
                <p className="text-destructive text-xs mt-1 text-right">
                  {validationErrors.issueDate}
                </p>
              )}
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
        </div>
        
        <div className="flex justify-between items-center pt-4">
          <Button
            variant="outline"
            onClick={handlePrevStep}
            disabled={isSubmitting}
          >
            חזור
          </Button>
          <Button 
            onClick={handleNextStep}
            isLoading={isSubmitting}
          >
            המשך
          </Button>
        </div>
      </CardContent>
    
      {/* Duplicate Invoice Alert Dialog */}
      <AlertDialog open={showDuplicateAlert} onOpenChange={setShowDuplicateAlert}>
        <AlertDialogContent className="max-w-md w-[90vw]" dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>נמצאה חשבונית כפולה</AlertDialogTitle>
            <AlertDialogDescription>
              כבר יש לך חשבונית עם המספר "{duplicateInvoiceNumber}" במערכת. האם תרצה להמשיך בכל מקרה?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:gap-0">
            <AlertDialogCancel onClick={handleCancelDuplicate}>בטל</AlertDialogCancel>
            <AlertDialogAction onClick={handleContinueWithDuplicate}>המשך בכל מקרה</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
} 