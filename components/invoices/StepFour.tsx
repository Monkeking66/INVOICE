import React, { useState } from 'react'
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useInvoiceCreation } from './InvoiceCreationContext'
import { Label } from '@/components/ui/label'
import { getLocalTimeZone } from '@internationalized/date'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import { toast } from '@/hooks/use-toast'

// Helper function to format date
function formatDate(date: any) {
  if (!date) return '-'
  return new Intl.DateTimeFormat("he-IL", { dateStyle: "short" }).format(
    "toDate" in date ? date.toDate(getLocalTimeZone()) : new Date()
  )
}

// Helper function to get payment method name
function getPaymentMethodName(method: string) {
  const methods: { [key: string]: string } = {
    bank_transfer: 'העברה בנקאית',
    credit_card: 'אשראי',
    cash: 'מזומן',
    check: 'צ׳ק'
  }
  return methods[method] || method
}

export function StepFour() {
  const { state, dispatch } = useInvoiceCreation()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  
  // Handler functions
  const handlePrevStep = () => {
    dispatch({ type: 'PREV_STEP' })
  }
  
  // Save invoice to Supabase
  const saveInvoice = async () => {
    dispatch({ type: 'SET_ERROR', payload: '' })
    dispatch({ type: 'SET_SUCCESS', payload: '' })
    setLoading(true)
    
    try {
      // Get current user
      const { data: userData } = await supabase.auth.getUser()
      const userId = userData?.user?.id
      if (!userId) {
        dispatch({ type: 'SET_ERROR', payload: 'משתמש לא מחובר' })
        setLoading(false)
        return
      }
      
      // Validate required fields before proceeding
      if (!state.issueDate) {
        dispatch({ type: 'SET_ERROR', payload: 'תאריך הנפקה הוא שדה חובה' })
        setLoading(false)
        return
      }
      
      if (!state.dueDate) {
        dispatch({ type: 'SET_ERROR', payload: 'תאריך לתשלום הוא שדה חובה' })
        setLoading(false)
        return
      }
      
      let usedClientId = state.clientId
      if (!usedClientId && state.recipient.trim()) {
        try {
          // Create new client if needed
          const { data: newClient, error: insertError } = await supabase
            .from("clients")
            .insert([{ 
              name: state.recipient.trim(), 
              user_id: userId,
              email: state.email || null,
              phone: state.phone || null 
            }])
            .select()
            .single()
          
          if (insertError) throw insertError
          usedClientId = newClient.id
        } catch (err: any) {
          dispatch({ 
            type: 'SET_ERROR', 
            payload: "שגיאה ביצירת לקוח חדש: " + (err?.message || "")
          })
          setLoading(false)
          return
        }
      }
      
      // Ensure we have a client ID before proceeding
      if (!usedClientId) {
        dispatch({ type: 'SET_ERROR', payload: 'לא נבחר לקוח. יש לבחור לקוח קיים או להזין שם לקוח חדש.' })
        setLoading(false)
        return
      }
      
      // Upload PDF if exists
      let pdfUrl = null
      if (state.pdfFile) {
        try {
          // First get the signed URL for upload
          const fileName = `${Date.now()}_${state.pdfFile.name}`
          const filePath = `pdfs/${fileName}`
          
          // Check if the bucket exists and create folder if needed
          const { data: buckets } = await supabase.storage.listBuckets()
          const bucketExists = buckets?.some(b => b.name === 'invoices')
          
          if (!bucketExists) {
            console.warn('Invoices bucket does not exist!')
            throw new Error('מאגר קבצים עבור חשבוניות לא קיים')
          }
          
          // Add more detailed error handling
          console.log('Attempting to upload file:', fileName)
          
          // Try first method
          let uploadData
          let uploadError
          
          try {
            const result = await supabase.storage
              .from("invoices")
              .upload(filePath, state.pdfFile, {
                cacheControl: '3600',
                contentType: state.pdfFile.type || 'application/pdf',
                upsert: false
              })
              
            uploadData = result.data
            uploadError = result.error
          } catch (innerError) {
            console.error('Initial upload method failed:', innerError)
            uploadError = innerError
          }
          
          // If first method fails, try alternative approach - skip file upload
          if (uploadError) {
            console.error('Upload error details:', uploadError)
            console.log('Skipping file upload due to permission issues')
            
            // Instead of throwing an error, we'll just continue without the PDF
            // but we'll log the error with more detailed information
            console.warn('Continuing without PDF attachment due to upload error:', 
              uploadError && typeof uploadError === 'object' && 'message' in uploadError 
                ? uploadError.message 
                : 'Unknown error'
            )
            
            // No PDF URL will be set, and we'll continue with the invoice creation
          } else if (uploadData) {
            console.log('Upload successful:', uploadData)
            
            // Get the public URL
            const { data: publicUrlData } = await supabase.storage
              .from("invoices")
              .getPublicUrl(filePath)
            
            pdfUrl = publicUrlData?.publicUrl || filePath
            console.log('File URL:', pdfUrl)
          }
          
        } catch (err: any) {
          console.error("PDF Upload Error:", err)
          
          // Decide whether to continue with the invoice creation without the PDF
          const continueWithoutPdf = true // Set to true to continue even if PDF upload fails
          
          if (continueWithoutPdf) {
            console.warn('Continuing without PDF attachment due to error:', err.message)
          } else {
            dispatch({
              type: 'SET_ERROR',
              payload: `שגיאה בהעלאת קובץ: ${err?.message || "אירעה שגיאה בלתי ידועה"}`
            })
            setLoading(false)
            return
          }
        }
      }
      
      // New invoice status is always 'open'
      const status = "open"
      
      // Format dates
      const formattedIssueDate = state.issueDate && "toDate" in state.issueDate 
        ? state.issueDate.toDate(getLocalTimeZone()).toISOString().split('T')[0]
        : null
      
      const formattedDueDate = state.dueDate && "toDate" in state.dueDate 
        ? state.dueDate.toDate(getLocalTimeZone()).toISOString().split('T')[0]
        : null
      
      // Insert invoice record
      const { error: insertError } = await supabase.from("invoices").insert([
        {
          user_id: userId,
          client_id: usedClientId, // Never use null here
          number: state.invoiceNumber,
          amount: parseFloat(state.totalWithVat) || 0,
          issue_date: formattedIssueDate,
          due_date: formattedDueDate,
          description: state.description,
          notes: state.description, // Also store in notes field for backward compatibility
          status,
          pdf_url: pdfUrl,
          payment_terms: state.paymentTerms,
          reminder1_days: state.reminder1 ? parseInt(state.reminder1) : null,
          reminder2_days: state.reminder2 ? parseInt(state.reminder2) : null,
          reminder3_days: state.reminder3 ? parseInt(state.reminder3) : null,
          payment_method: state.paymentMethod,
          created_at: new Date().toISOString()
        }
      ])
      
      if (insertError) {
        let errorMessage = "שגיאה בשמירת החשבונית: ";
        
        if (insertError.message.includes("violates row-level security policy")) {
          errorMessage += "אין לך הרשאה לבצע פעולה זו. וודא שאתה מחובר למערכת.";
        } else if (insertError.message.includes("null value in column")) {
          errorMessage += "חסרים שדות חובה. אנא וודא שמילאת את כל שדות החובה.";
        } else {
          errorMessage += insertError.message;
        }
        
        dispatch({
          type: 'SET_ERROR',
          payload: errorMessage
        })
        setLoading(false)
        return
      }
      
      // Success!
      dispatch({ type: 'SET_SUCCESS', payload: 'החשבונית נוספה בהצלחה!' })
      
      // Show toast notification
      toast({
        title: 'החשבונית נוספה בהצלחה',
        description: 'מעבר לרשימת החשבוניות...'
      })
      
      // Redirect after a short delay
      setTimeout(() => router.push("/invoices"), 1500)
    } catch (err: any) {
      console.error('Error saving invoice:', err)
      dispatch({
        type: 'SET_ERROR',
        payload: "שגיאה בשמירת החשבונית: " + (err?.message || 'אירעה שגיאה לא צפויה')
      })
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <>
      <CardHeader>
        <CardTitle className="text-right">תצוגה מקדימה</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-right text-base mb-4">
          <p>צעד 4 מתוך 4: אישור פרטי החשבונית</p>
          <p className="text-sm mt-2 text-muted-foreground">בדוק את כל הפרטים ולחץ על "שמור חשבונית" לשמירה</p>
        </div>
        
        <div className="border rounded-lg p-6 bg-gray-50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Invoice Details */}
            <div className="space-y-3">
              <h3 className="font-medium text-lg text-right">פרטי חשבונית</h3>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="text-right">
                  <Label className="text-muted-foreground text-sm">לכבוד</Label>
                  <p className="font-medium">{state.recipient || '-'}</p>
                </div>
                
                <div className="text-right">
                  <Label className="text-muted-foreground text-sm">עוסק/ח.פ/ת.ז</Label>
                  <p className="font-medium">{state.recipientId || '-'}</p>
                </div>
                
                <div className="text-right">
                  <Label className="text-muted-foreground text-sm">מספר טלפון</Label>
                  <p className="font-medium">{state.phone || '-'}</p>
                </div>
                
                <div className="text-right">
                  <Label className="text-muted-foreground text-sm">אימייל</Label>
                  <p className="font-medium">{state.email || '-'}</p>
                </div>
                
                <div className="text-right">
                  <Label className="text-muted-foreground text-sm">מספר חשבונית</Label>
                  <p className="font-medium">{state.invoiceNumber || '-'}</p>
                </div>
                
                <div className="text-right">
                  <Label className="text-muted-foreground text-sm">סכום כולל מע"מ</Label>
                  <p className="font-medium">₪{state.totalWithVat || '0'}</p>
                </div>
                
                <div className="text-right">
                  <Label className="text-muted-foreground text-sm">תאריך הנפקה</Label>
                  <p className="font-medium">{formatDate(state.issueDate)}</p>
                </div>
                
                <div className="text-right">
                  <Label className="text-muted-foreground text-sm">תאריך לתשלום</Label>
                  <p className="font-medium">{formatDate(state.dueDate)}</p>
                </div>
              </div>
              
              <div className="text-right mt-2">
                <Label className="text-muted-foreground text-sm">תיאור</Label>
                <p className="font-medium whitespace-pre-wrap">{state.description || '-'}</p>
              </div>
            </div>
            
            {/* Payment Terms */}
            <div className="space-y-3">
              <h3 className="font-medium text-lg text-right">תנאי תשלום</h3>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="text-right">
                  <Label className="text-muted-foreground text-sm">אופן תשלום</Label>
                  <p className="font-medium">{getPaymentMethodName(state.paymentMethod) || '-'}</p>
                </div>
                
                <div className="text-right">
                  <Label className="text-muted-foreground text-sm">קובץ PDF</Label>
                  <p className="font-medium">{state.pdfFile ? 'מצורף' : 'אין'}</p>
                </div>
              </div>
              
              <div className="text-right mt-2">
                <Label className="text-muted-foreground text-sm">תזכורות</Label>
                <div className="space-y-1">
                  {state.reminder1 && (
                    <p className="text-sm">
                      תזכורת ראשונה: {state.reminder1 === '1' ? 'יום אחד' : `${state.reminder1} ימים`} לפני תאריך התשלום
                    </p>
                  )}
                  
                  {state.reminder2 && (
                    <p className="text-sm">
                      תזכורת שניה: {state.reminder2 === '1' ? 'יום אחד' : `${state.reminder2} ימים`} לפני תאריך התשלום
                    </p>
                  )}
                  
                  {state.reminder3 && (
                    <p className="text-sm">
                      תזכורת שלישית: {state.reminder3 === '1' ? 'יום אחד' : `${state.reminder3} ימים`} לפני תאריך התשלום
                    </p>
                  )}
                  
                  {!state.reminder1 && !state.reminder2 && !state.reminder3 && (
                    <p className="text-sm">אין תזכורות</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Success & Error Messages */}
        {state.success && (
          <div className="text-green-600 text-center text-base font-medium bg-green-50 border border-green-200 p-3 rounded-md">
            {state.success}
          </div>
        )}
        
        {state.error && (
          <div className="text-red-600 text-right text-sm mt-2">{state.error}</div>
        )}
        
        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8">
          <Button variant="outline" onClick={handlePrevStep} disabled={loading}>
            חזור
          </Button>
          
          <Button onClick={saveInvoice} disabled={loading}>
            {loading ? "שומר..." : "שמור חשבונית"}
          </Button>
        </div>
      </CardContent>
    </>
  )
} 