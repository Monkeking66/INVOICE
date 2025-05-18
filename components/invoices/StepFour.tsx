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
      
      console.log("Creating invoice with client data:", {
        recipient: state.recipient,
        recipientId: state.recipientId,
        phone: state.phone,
        email: state.email,
        invoiceNumber: state.invoiceNumber
      })
      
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
      
      // Check for duplicate invoice number if an invoice number was provided
      if (state.invoiceNumber) {
        try {
          const { data: existingInvoices, error: checkError } = await supabase
            .from("invoices")
            .select("id, number")
            .eq("user_id", userId)
            .eq("number", state.invoiceNumber)
            .limit(1)
          
          if (checkError) {
            console.error("Error checking for duplicate invoice:", checkError)
          } else if (existingInvoices && existingInvoices.length > 0) {
            // Found a duplicate invoice number
            const confirmContinue = window.confirm(
              `היי, שמנו לב שכבר יש לך חשבונית עם המספר "${state.invoiceNumber}" במערכת. האם תרצה להמשיך בכל מקרה?`
            )
            
            if (!confirmContinue) {
              setLoading(false)
              return // Stop the process if the user doesn't want to continue
            }
          }
        } catch (err) {
          console.error("Error checking for duplicate invoice:", err)
          // Continue despite the error to not block the user
        }
      }
      
      let usedClientId = state.clientId
      if (!usedClientId && state.recipient.trim()) {
        try {
          // First, check if this business ID exists (if provided)
          let existingClients = null;
          
          if (state.recipientId && state.recipientId.trim()) {
            console.log("Looking for client with business ID:", state.recipientId);
            const { data: clientsByBusinessId, error: businessIdError } = await supabase
              .from("clients")
              .select("id, name, email, phone, business_id")
              .eq("user_id", userId)
              .eq("business_id", state.recipientId.trim())
              .limit(1);
              
            if (businessIdError) {
              console.error("Error searching for client by business ID:", businessIdError);
            } else if (clientsByBusinessId && clientsByBusinessId.length > 0) {
              existingClients = clientsByBusinessId;
              console.log("Found client by business ID:", existingClients);
            }
          }
          
          // If no client found by business ID, check by name
          if (!existingClients) {
            const { data: clientsByName, error: searchError } = await supabase
              .from("clients")
              .select("id, name, email, phone, business_id")
              .eq("user_id", userId)
              .ilike("name", state.recipient.trim())
              .limit(1);
            
            if (searchError) {
              console.error("Error searching for existing clients by name:", searchError);
            } else if (clientsByName && clientsByName.length > 0) {
              existingClients = clientsByName;
              console.log("Found client by name:", existingClients);
            }
          }
          
          if (existingClients && existingClients.length > 0) {
            // Use the existing client instead of creating a new one
            console.log("Using existing client:", existingClients[0]);
            usedClientId = existingClients[0].id;
            
            // Always update contact info to ensure it's current
            try {
              // Try with the dedicated function first
              const { data: rpcResult, error: rpcError } = await supabase.rpc(
                'ensure_client_contact_info',
                { 
                  client_id_param: existingClients[0].id,
                  phone_param: state.phone || null,
                  email_param: state.email || null,
                  business_id_param: state.recipientId || null
                }
              )
              
              if (rpcError) {
                console.error("Error calling ensure_client_contact_info:", rpcError)
                
                // Fall back to direct update
                const { error: updateError } = await supabase
                  .from("clients")
                  .update({ 
                    phone: state.phone || existingClients[0].phone,
                    email: state.email || existingClients[0].email,
                    business_id: state.recipientId || null
                  })
                  .eq("id", existingClients[0].id)
                
                if (updateError) {
                  console.error("Error updating client contact info:", updateError)
                }
              } else if (rpcResult && rpcResult.success) {
                console.log("Client updated successfully:", rpcResult.data)
              }
            } catch (updateEx) {
              console.error("Exception updating client:", updateEx)
            }
          } else {
            // No existing client found, create a new one
            const { data: newClient, error: insertError } = await supabase
              .from("clients")
              .insert([{ 
                name: state.recipient.trim(), 
                user_id: userId,
                email: state.email || null,
                phone: state.phone || null,
                business_id: state.recipientId || null
              }])
              .select()
              .single()
            
            if (insertError) throw insertError
            usedClientId = newClient.id
          }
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
          // Generate a consistent filename format with timestamp to avoid conflicts
          const timestamp = Date.now()
          const cleanFileName = state.pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')
          const fileName = `${timestamp}_${cleanFileName}`
          
          // Generate a storage path that includes the user ID for security
          // Get the current user ID again to ensure we're using it in the path
          const { data: currentUserData } = await supabase.auth.getUser()
          const currentUserId = currentUserData?.user?.id
          
          if (!currentUserId) {
            throw new Error('לא ניתן לזהות את המשתמש הנוכחי')
          }
          
          // Include user ID in path for RLS policies to work correctly
          const filePath = `pdfs/${currentUserId}/${fileName}`
          
          console.log('Preparing to upload PDF with path:', filePath)
          
          // First check if the bucket exists
          const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets()
          
          if (bucketsError) {
            // If we can't list buckets, it's likely a permissions issue
            // Just continue with the upload as the bucket probably exists
            console.warn('Error checking buckets, continuing anyway:', bucketsError)
          } else {
            const bucketExists = buckets?.some(b => b.name === 'invoices')
            
            // Create bucket if needed, but don't stop the flow if it fails
            if (!bucketExists) {
              console.log('Invoices bucket does not exist, attempting to create it')
              
              try {
                const { data, error: createError } = await supabase.storage.createBucket('invoices', { 
                  public: false,
                  fileSizeLimit: 5242880 // 5MB
                })
                
                if (createError) {
                  // Just log the error but continue with upload
                  console.warn('Error creating bucket:', createError)
                  console.log('Continuing with upload anyway, bucket might exist despite listBuckets result')
                } else {
                  console.log('Successfully created invoices bucket:', data)
                }
              } catch (bucketError: any) {
                // If we can't create the bucket, we'll try using it anyway
                // It might exist but the user might not have permission to create buckets
                console.warn('Failed to create bucket, continuing anyway:', bucketError)
              }
            }
          }
          
          // Try to upload the file - this will work if the bucket exists
          // even if the user doesn't have permission to create or list buckets
          console.log('Uploading file to path:', filePath)
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from("invoices")
            .upload(filePath, state.pdfFile, {
              cacheControl: '3600',
              contentType: state.pdfFile.type || 'application/pdf',
              upsert: true // Use upsert to avoid conflicts
            })
              
          if (uploadError) {
            console.error('Upload error details:', uploadError)
            throw new Error(`שגיאה בהעלאת קובץ: ${uploadError.message}`)
          }
            
          if (uploadData) {
            console.log('Upload successful:', uploadData)
            
            // Store the complete path to ensure consistency
            pdfUrl = filePath
            console.log('Saving PDF path:', pdfUrl)
          } else {
            console.warn('Upload succeeded but no data returned')
            // Still store the path as it should be valid
            pdfUrl = filePath
          }
          
        } catch (err: any) {
          console.error("PDF Upload Error:", err)
          
          // Show a user-friendly error message
          toast({
            title: "שגיאה בהעלאת הקובץ",
            description: err?.message || "אירעה שגיאה בהעלאת קובץ PDF",
            variant: "destructive"
          })
          
          // Decide whether to continue with the invoice creation without the PDF
          const continueWithoutPdf = window.confirm(
            'לא ניתן היה להעלות את קובץ ה-PDF. האם ברצונך להמשיך ביצירת החשבונית ללא קובץ?'
          )
          
          if (!continueWithoutPdf) {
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