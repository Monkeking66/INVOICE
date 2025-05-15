"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { PageTransition } from "@/components/ui/page-transition"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Search, Plus, Filter, Download, Share2, Edit, Eye } from "lucide-react"
import Link from "next/link"
import { Money } from "@/components/ui/money"
import { supabase } from "@/lib/supabaseClient"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog'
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
import { toast } from '@/hooks/use-toast'

// Define interface for the displayed invoice
interface InvoiceDisplay {
  id: string;
  number: string | null;
  amount: number;
  issue_date: string;
  due_date: string;
  status: string;
  client_name: string;
  client_phone: string;
  client_email: string;
  pdf_url: string | null;
  client_id: string | null;
}

export default function InvoicesPage() {
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([])
  const [invoices, setInvoices] = useState<InvoiceDisplay[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const isInitialMount = useRef(true)
  
  // State for PDF viewer dialog
  const [isPdfDialogOpen, setIsPdfDialogOpen] = useState(false)
  const [currentPdfUrl, setCurrentPdfUrl] = useState<string | null>(null)
  const [currentInvoiceNumber, setCurrentInvoiceNumber] = useState<string>('')
  
  // State for inline editing
  const [editingPhone, setEditingPhone] = useState<{id: string, value: string} | null>(null)
  const [editingEmail, setEditingEmail] = useState<{id: string, value: string} | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [pendingSaveAction, setPendingSaveAction] = useState<{
    type: 'phone' | 'email',
    invoiceId: string,
    clientId: string | null
  } | null>(null)
  
  // Refs for detecting outside clicks
  const phoneInputRef = useRef<HTMLDivElement>(null)
  const emailInputRef = useRef<HTMLDivElement>(null)
  
  // Memoize the fetchInvoices function to prevent it from changing on every render
  const fetchInvoices = useCallback(async () => {
    if (!isInitialMount.current) return
    
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from("invoices")
        .select(`
          id, 
          number, 
          amount, 
          issue_date, 
          due_date, 
          status,
          pdf_url,
          clients (
            id,
            name,
            phone,
            email
          )
        `)
        .order("created_at", { ascending: false })

      if (error) {
        throw error
      }

      if (data) {
        // Transform the data to a flatter structure
        const transformedData = data.map((invoice: any) => ({
          id: invoice.id,
          number: invoice.number,
          amount: invoice.amount,
          issue_date: invoice.issue_date,
          due_date: invoice.due_date,
          status: invoice.status,
          pdf_url: invoice.pdf_url,
          client_name: invoice.clients ? invoice.clients.name : 'לא מוגדר',
          client_phone: invoice.clients && invoice.clients.phone ? invoice.clients.phone : '—',
          client_email: invoice.clients && invoice.clients.email ? invoice.clients.email : '—',
          client_id: invoice.clients ? invoice.clients.id : null
        } as InvoiceDisplay))
        setInvoices(transformedData)
      }
      isInitialMount.current = false
    } catch (error) {
      toast({
        title: "שגיאה בטעינת נתונים",
        description: "לא ניתן לטעון את רשימת החשבוניות",
        variant: "destructive"
      })
      console.error("Error fetching invoices:", error)
      isInitialMount.current = false
    } finally {
      setLoading(false)
    }
  }, [])
  
  // Use a separate function for manual refreshes
  const refreshInvoices = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from("invoices")
        .select(`
          id, 
          number, 
          amount, 
          issue_date, 
          due_date, 
          status,
          pdf_url,
          clients (
            id,
            name,
            phone,
            email
          )
        `)
        .order("created_at", { ascending: false })

      if (error) {
        throw error
      }

      if (data) {
        // Transform the data to a flatter structure
        const transformedData = data.map((invoice: any) => ({
          id: invoice.id,
          number: invoice.number,
          amount: invoice.amount,
          issue_date: invoice.issue_date,
          due_date: invoice.due_date,
          status: invoice.status,
          pdf_url: invoice.pdf_url,
          client_name: invoice.clients ? invoice.clients.name : 'לא מוגדר',
          client_phone: invoice.clients && invoice.clients.phone ? invoice.clients.phone : '—',
          client_email: invoice.clients && invoice.clients.email ? invoice.clients.email : '—',
          client_id: invoice.clients ? invoice.clients.id : null
        } as InvoiceDisplay))
        setInvoices(transformedData)
      }
    } catch (error) {
      toast({
        title: "שגיאה בטעינת נתונים",
        description: "לא ניתן לטעון את רשימת החשבוניות",
        variant: "destructive"
      })
      console.error("Error refreshing invoices:", error)
    } finally {
      setLoading(false)
    }
  }
  
  useEffect(() => {
    fetchInvoices()
    
    // Add click outside handler
    const handleClickOutside = (event: MouseEvent) => {
      if (editingPhone && phoneInputRef.current && !phoneInputRef.current.contains(event.target as Node)) {
        if (hasUnsavedChanges) {
          setPendingSaveAction({
            type: 'phone',
            invoiceId: editingPhone.id,
            clientId: invoices.find(i => i.id === editingPhone.id)?.client_id || null
          })
          setShowConfirmDialog(true)
        } else {
          setEditingPhone(null)
        }
      } else if (editingEmail && emailInputRef.current && !emailInputRef.current.contains(event.target as Node)) {
        if (hasUnsavedChanges) {
          setPendingSaveAction({
            type: 'email',
            invoiceId: editingEmail.id,
            clientId: invoices.find(i => i.id === editingEmail.id)?.client_id || null
          })
          setShowConfirmDialog(true)
        } else {
          setEditingEmail(null)
        }
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [editingPhone, editingEmail, hasUnsavedChanges, invoices, fetchInvoices])
  
  const toggleInvoice = (invoiceId: string) => {
    setSelectedInvoices(prev => 
      prev.includes(invoiceId)
        ? prev.filter(id => id !== invoiceId)
        : [...prev, invoiceId]
    )
  }
  
  const toggleAllInvoices = () => {
    setSelectedInvoices(prev => 
      prev.length === invoices.length ? [] : invoices.map(invoice => invoice.id)
    )
  }
  
  // Format date in DD.MM.YYYY format for Hebrew locale
  const formatDate = (dateString: string) => {
    if (!dateString) return ""
    const date = new Date(dateString);
    return date.toLocaleDateString("he-IL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  };
  
  // Function to open PDF view dialog
  const openPdfDialog = async (invoiceId: string, pdfUrl: string | null, invoiceNumber: string) => {
    if (!pdfUrl) {
      toast({
        title: "אין קובץ PDF",
        description: "לא נמצא קובץ PDF מצורף לחשבונית זו",
        variant: "destructive"
      })
      return
    }
    
    try {
      // Check if pdfUrl is already a full URL or just a path
      if (pdfUrl.startsWith('http')) {
        // Already a full URL
        setCurrentPdfUrl(pdfUrl)
      } else {
        // It's a path, get the public URL
        // Remove any 'pdfs/' prefix if present to match storage structure
        const storagePath = pdfUrl.replace(/^pdfs\//, '')
        
        const { data } = await supabase.storage
          .from('invoices')
          .getPublicUrl(storagePath)
          
        if (!data?.publicUrl) {
          throw new Error('Could not generate public URL')
        }
          
        setCurrentPdfUrl(data.publicUrl)
      }
      
      setCurrentInvoiceNumber(invoiceNumber || `חשבונית ${invoiceId.substring(0, 8)}`)
      setIsPdfDialogOpen(true)
    } catch (error) {
      console.error('Error fetching PDF URL:', error)
      toast({
        title: "שגיאה",
        description: "אירעה שגיאה בטעינת קובץ ה-PDF",
        variant: "destructive"
      })
    }
  }
  
  // Function to download PDF
  const handleDownloadPdf = async () => {
    if (!currentPdfUrl) return
    
    try {
      // Create a temporary link and trigger download
      const a = document.createElement('a')
      a.href = currentPdfUrl
      a.download = `${currentInvoiceNumber}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } catch (error) {
      console.error('Error downloading PDF:', error)
      toast({
        title: "שגיאה",
        description: "אירעה שגיאה בהורדת ה-PDF",
        variant: "destructive"
      })
    }
  }
  
  // Function to share PDF
  const handleSharePdf = async () => {
    if (!currentPdfUrl) return
    
    try {
      if (navigator.share) {
        await navigator.share({
          title: currentInvoiceNumber,
          url: currentPdfUrl
        })
      } else {
        // Fallback for browsers that don't support Web Share API
        navigator.clipboard.writeText(currentPdfUrl)
        toast({
          title: "הקישור הועתק",
          description: "קישור לחשבונית הועתק ללוח"
        })
      }
    } catch (error) {
      console.error('Error sharing PDF:', error)
      toast({
        title: "שגיאה",
        description: "אירעה שגיאה בשיתוף ה-PDF",
        variant: "destructive"
      })
    }
  }
  
  // Functions to handle inline editing
  const startEditingPhone = (id: string, value: string) => {
    setEditingPhone({ id, value: value === '—' ? '' : value })
    setHasUnsavedChanges(false)
  }
  
  const startEditingEmail = (id: string, value: string) => {
    setEditingEmail({ id, value: value === '—' ? '' : value })
    setHasUnsavedChanges(false)
  }
  
  const handlePhoneChange = (value: string) => {
    if (editingPhone) {
      setEditingPhone({ ...editingPhone, value })
      setHasUnsavedChanges(editingPhone.value !== value)
    }
  }
  
  const handleEmailChange = (value: string) => {
    if (editingEmail) {
      setEditingEmail({ ...editingEmail, value })
      setHasUnsavedChanges(editingEmail.value !== value)
    }
  }
  
  const savePhoneEdit = async (invoiceId: string, clientId: string | null) => {
    if (!editingPhone || !clientId) return
    
    try {
      console.log('Updating phone for client:', clientId, 'to:', editingPhone.value)
      const { error, data } = await supabase
        .from('clients')
        .update({ phone: editingPhone.value || null })
        .eq('id', clientId)
        .select()
      
      if (error) {
        console.error('Database error updating phone:', error)
        throw error
      }
      
      if (!data || data.length === 0) {
        throw new Error('No client record was updated')
      }
      
      toast({
        title: "מספר טלפון עודכן",
        description: "מספר הטלפון עודכן בהצלחה"
      })
      
      // Update local state
      setInvoices(prev => prev.map(invoice => 
        invoice.client_id === clientId 
          ? { ...invoice, client_phone: editingPhone.value || '—' } 
          : invoice
      ))
      
      setEditingPhone(null)
      setHasUnsavedChanges(false)
    } catch (error) {
      console.error('Error updating phone:', error)
      toast({
        title: "שגיאה",
        description: "אירעה שגיאה בעדכון מספר הטלפון",
        variant: "destructive"
      })
    }
  }
  
  const saveEmailEdit = async (invoiceId: string, clientId: string | null) => {
    if (!editingEmail || !clientId) return
    
    try {
      console.log('Updating email for client:', clientId, 'to:', editingEmail.value)
      const { error, data } = await supabase
        .from('clients')
        .update({ email: editingEmail.value || null })
        .eq('id', clientId)
        .select()
      
      if (error) {
        console.error('Database error updating email:', error)
        throw error
      }
      
      if (!data || data.length === 0) {
        throw new Error('No client record was updated')
      }
      
      toast({
        title: "כתובת אימייל עודכנה",
        description: "כתובת האימייל עודכנה בהצלחה"
      })
      
      // Update local state - update ALL invoices with this client_id
      setInvoices(prev => prev.map(invoice => 
        invoice.client_id === clientId 
          ? { ...invoice, client_email: editingEmail.value || '—' } 
          : invoice
      ))
      
      setEditingEmail(null)
      setHasUnsavedChanges(false)
    } catch (error) {
      console.error('Error updating email:', error)
      toast({
        title: "שגיאה",
        description: "אירעה שגיאה בעדכון כתובת האימייל",
        variant: "destructive"
      })
    }
  }
  
  const handleConfirmSave = () => {
    if (pendingSaveAction) {
      if (pendingSaveAction.type === 'phone') {
        savePhoneEdit(pendingSaveAction.invoiceId, pendingSaveAction.clientId)
      } else {
        saveEmailEdit(pendingSaveAction.invoiceId, pendingSaveAction.clientId)
      }
      setPendingSaveAction(null)
      setShowConfirmDialog(false)
    }
  }
  
  const handleCancelSave = () => {
    // Discard changes
    setEditingPhone(null)
    setEditingEmail(null)
    setHasUnsavedChanges(false)
    setPendingSaveAction(null)
    setShowConfirmDialog(false)
  }
  
  return (
    <PageTransition>
      <div className="space-y-6" dir="rtl">
        <div className="flex justify-between items-center">
          <h1 className="page-heading mb-0">חשבוניות</h1>
          <Button asChild>
            <Link href="/invoices/create" className="flex flex-row-reverse items-center">
              <Plus className="h-4 w-4 mr-2 ml-0" />
              חשבונית חדשה
            </Link>
          </Button>
        </div>
        
        <Card>
          <div className="p-4 border-b">
            <div className="flex gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input 
                  placeholder="חיפוש חשבוניות..." 
                  className="pr-10 text-right"
                  dir="rtl"
                />
              </div>
              <Select dir="rtl">
                <SelectTrigger className="w-[180px] text-right">
                  <SelectValue placeholder="סטטוס" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">הכל</SelectItem>
                  <SelectItem value="pending">ממתין</SelectItem>
                  <SelectItem value="paid">שולם</SelectItem>
                  <SelectItem value="overdue">באיחור</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" className="flex flex-row-reverse items-center">
                <Filter className="h-4 w-4 mr-2 ml-0" />
                סינון
              </Button>
            </div>
            
            {selectedInvoices.length > 0 && (
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">
                  {selectedInvoices.length} חשבוניות נבחרו
                </span>
                <Button variant="outline" size="sm">
                  שלח תזכורת
                </Button>
                <Button variant="outline" size="sm">
                  הורד PDF
                </Button>
                <Button variant="outline" size="sm" className="text-destructive">
                  מחק
                </Button>
              </div>
            )}
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full table-fixed" dir="rtl">
              <colgroup>
                <col style={{ width: "4%" }} /> {/* Checkbox */}
                <col style={{ width: "13%" }} /> {/* Client */}
                <col style={{ width: "10%" }} /> {/* Invoice # */}
                <col style={{ width: "13%" }} /> {/* Phone */}
                <col style={{ width: "13%" }} /> {/* Email */}
                <col style={{ width: "10%" }} /> {/* View */}
                <col style={{ width: "8%" }} /> {/* Amount */}
                <col style={{ width: "9%" }} /> {/* Issue Date */}
                <col style={{ width: "10%" }} /> {/* Due Date */}
                <col style={{ width: "10%" }} /> {/* Status */}
              </colgroup>
              <thead>
                <tr className="border-b text-center bg-gray-50">
                  <th className="p-3 font-medium text-center">
                    <Checkbox
                      checked={selectedInvoices.length === invoices.length}
                      onCheckedChange={toggleAllInvoices}
                    />
                  </th>
                  <th className="p-3 font-medium text-center">לקוח</th>
                  <th className="p-3 font-medium text-center">מספר חשבונית</th>
                  <th className="p-3 font-medium text-center">טלפון</th>
                  <th className="p-3 font-medium text-center">אימייל</th>
                  <th className="p-3 font-medium text-center">צפייה בחשבונית</th>
                  <th className="p-3 font-medium text-center">סכום</th>
                  <th className="p-3 font-medium text-center">תאריך הנפקה</th>
                  <th className="p-3 font-medium text-center">תאריך לתשלום</th>
                  <th className="p-3 font-medium text-center">סטטוס</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={10} className="text-center p-8">
                      <div className="flex justify-center">
                        <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
                      </div>
                    </td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center p-8 text-muted-foreground">
                      לא נמצאו חשבוניות
                    </td>
                  </tr>
                ) : (
                  invoices.map((invoice) => (
                    <tr 
                      key={invoice.id} 
                      className={`border-b hover:bg-muted/50 transition-colors text-center ${
                        invoice.status === "overdue" ? "bg-rose-50" :
                        invoice.status === "paid" ? "bg-green-50" : ""
                      }`}
                    >
                      <td className="p-2 text-center">
                        <Checkbox
                          checked={selectedInvoices.includes(invoice.id)}
                          onCheckedChange={() => toggleInvoice(invoice.id)}
                        />
                      </td>
                      <td className="p-2 text-center font-medium">
                        {invoice.client_name}
                      </td>
                      <td className="p-2 text-center">{invoice.number || invoice.id.substring(0, 8)}</td>
                      <td className="p-2 text-center space-y-1">
                        {editingPhone && editingPhone.id === invoice.id ? (
                          <div ref={phoneInputRef} className="flex flex-col space-y-1 items-center mx-auto">
                            <Input
                              value={editingPhone.value}
                              onChange={(e) => handlePhoneChange(e.target.value)}
                              className="h-7 text-center w-auto min-w-[120px]"
                              dir="rtl"
                              autoFocus
                              style={{ width: `${Math.max(120, editingPhone.value.length * 10)}px` }}
                            />
                            <Button
                              size="sm"
                              className="h-6 px-2 text-xs"
                              onClick={() => savePhoneEdit(invoice.id, invoice.client_id)}
                            >
                              שמור
                            </Button>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1">
                            <div>{invoice.client_phone}</div>
                            <Button 
                              variant="secondary" 
                              size="sm"
                              className="h-5 px-2 bg-gray-100 hover:bg-gray-200 rounded-full text-xs"
                              onClick={() => startEditingPhone(invoice.id, invoice.client_phone)}
                            >
                              <Edit className="h-2.5 w-2.5 ml-1" />
                              עריכה
                            </Button>
                          </div>
                        )}
                      </td>
                      <td className="p-2 text-center space-y-1">
                        {editingEmail && editingEmail.id === invoice.id ? (
                          <div ref={emailInputRef} className="flex flex-col space-y-1 items-center mx-auto">
                            <Input
                              value={editingEmail.value}
                              onChange={(e) => handleEmailChange(e.target.value)}
                              className="h-7 text-center w-auto min-w-[120px]"
                              dir="rtl"
                              autoFocus
                              style={{ width: `${Math.max(120, editingEmail.value.length * 8)}px` }}
                            />
                            <Button
                              size="sm"
                              className="h-6 px-2 text-xs"
                              onClick={() => saveEmailEdit(invoice.id, invoice.client_id)}
                            >
                              שמור
                            </Button>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1">
                            <div>{invoice.client_email}</div>
                            <Button 
                              variant="secondary" 
                              size="sm"
                              className="h-5 px-2 bg-gray-100 hover:bg-gray-200 rounded-full text-xs"
                              onClick={() => startEditingEmail(invoice.id, invoice.client_email)}
                            >
                              <Edit className="h-2.5 w-2.5 ml-1" />
                              עריכה
                            </Button>
                          </div>
                        )}
                      </td>
                      <td className="p-2 text-center">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex items-center gap-1 mx-auto h-7 px-2 text-xs"
                          onClick={() => openPdfDialog(
                            invoice.id, 
                            invoice.pdf_url, 
                            invoice.number || invoice.id.substring(0, 8)
                          )}
                        >
                          <Eye className="h-2.5 w-2.5" />
                          לחץ כאן
                        </Button>
                      </td>
                      <td className="p-2 text-center">
                        <Money amount={invoice.amount} />
                      </td>
                      <td className="p-2 text-center">
                        {formatDate(invoice.issue_date)}
                      </td>
                      <td className="p-2 text-center">
                        {formatDate(invoice.due_date)}
                      </td>
                      <td className="p-2 text-center">
                        <span className={`inline-block px-2 py-1 rounded-full text-xs ${
                          invoice.status === "paid"
                            ? "bg-green-50 text-green-700"
                            : invoice.status === "overdue"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-amber-50 text-amber-700"
                        }`}>
                          {invoice.status === "paid" 
                            ? "שולם" 
                            : invoice.status === "overdue"
                              ? "באיחור"
                              : "פתוחה"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
        
        {/* PDF Viewer Dialog */}
        <Dialog open={isPdfDialogOpen} onOpenChange={setIsPdfDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh]" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-right">
                {currentInvoiceNumber}
              </DialogTitle>
            </DialogHeader>
            
            <div className="h-[60vh] overflow-auto bg-gray-100 rounded-md border">
              {currentPdfUrl ? (
                <iframe
                  src={`${currentPdfUrl}#toolbar=0`}
                  className="w-full h-full"
                  title="תצוגת PDF"
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p>אין אפשרות להציג את ה-PDF</p>
                </div>
              )}
            </div>
            
            <DialogFooter className="flex justify-center gap-4">
              <Button 
                onClick={handleDownloadPdf}
                className="flex gap-2 items-center"
              >
                <Download className="h-4 w-4" />
                להורדה
              </Button>
              <Button 
                onClick={handleSharePdf}
                className="flex gap-2 items-center"
              >
                <Share2 className="h-4 w-4" />
                לשיתוף
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        {/* Confirm Save Dialog */}
        <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>האם לשמור את השינויים?</AlertDialogTitle>
              <AlertDialogDescription>
                ביצעת שינויים שלא נשמרו. האם ברצונך לשמור את השינויים?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={handleCancelSave}>ביטול</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmSave}>שמור</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </PageTransition>
  )
}