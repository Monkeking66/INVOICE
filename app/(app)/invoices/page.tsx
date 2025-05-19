"use client"

import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { PageTransition } from "@/components/ui/page-transition"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Search, Plus, Filter, Download, Share2, Edit, Eye, Trash2 } from "lucide-react"
import Link from "next/link"
import { Money } from "@/components/ui/money"
import { supabase } from "@/lib/supabaseClient"
import { getValidPdfUrl, extractStoragePath } from "@/lib/pdfUtils"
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

// Custom component for text that may overflow
const TextWithOverflow = ({ children, dir = "rtl" }: { children: React.ReactNode; dir?: "ltr" | "rtl" }) => {
  const [hasOverflow, setHasOverflow] = useState(false);
  const textRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const checkOverflow = () => {
      const element = textRef.current;
      if (element) {
        setHasOverflow(element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth);
      }
    };
    
    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [children]);
  
  return (
    <div className="relative group h-full">
      <div 
        ref={textRef} 
        className="w-full overflow-hidden break-all whitespace-normal text-center text-sm max-h-[60px] py-1"
        style={{ wordBreak: 'break-word', hyphens: 'auto', direction: dir }}
      >
        {children}
      </div>
      {hasOverflow && (
        <div className="absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-white dark:from-background to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
      )}
    </div>
  );
};

export default function InvoicesPage() {
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([])
  const [invoices, setInvoices] = useState<InvoiceDisplay[]>([])
  const [filteredInvoices, setFilteredInvoices] = useState<InvoiceDisplay[]>([])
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
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pendingSaveAction, setPendingSaveAction] = useState<{
    type: 'phone' | 'email',
    invoiceId: string,
    clientId: string | null
  } | null>(null)
  
  // State for search and filtering
  const [searchInputValue, setSearchInputValue] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  
  // State for delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [itemsToDelete, setItemsToDelete] = useState<string[]>([])
  
  // Refs for detecting outside clicks
  const phoneInputRef = useRef<HTMLDivElement>(null)
  const emailInputRef = useRef<HTMLDivElement>(null)
  
  // Add debounce for search
  const [searchQuery, setSearchQuery] = useState("")
  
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
        setFilteredInvoices(transformedData)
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
  
  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInputValue)
    }, 300)
    
    return () => clearTimeout(timer)
  }, [searchInputValue])
  
  // Use memo for filtering
  const filteredInvoicesMemo = useMemo(() => {
    if (!invoices.length) return []
    
    let results = [...invoices]
    
    // Apply search
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      results = results.filter(inv => 
        (inv.client_name && inv.client_name.toLowerCase().includes(query)) ||
        (inv.number && inv.number.toLowerCase().includes(query)) ||
        (inv.client_phone && inv.client_phone.toLowerCase().includes(query)) ||
        (inv.client_email && inv.client_email.toLowerCase().includes(query))
      )
    }
    
    // Apply status filter
    if (statusFilter && statusFilter !== 'all') {
      results = results.filter(inv => inv.status === statusFilter)
    }
    
    return results
  }, [invoices, searchQuery, statusFilter])
  
  // Update filtered invoices when memo changes
  useEffect(() => {
    setFilteredInvoices(filteredInvoicesMemo)
  }, [filteredInvoicesMemo])
  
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
        setFilteredInvoices(transformedData)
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
  
  // Initial data loading
  useEffect(() => {
    fetchInvoices()
  }, [fetchInvoices])
  
  // Add click outside handler
  useEffect(() => {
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
    
    // Use mousedown instead of click to prevent conflicts with input focus
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [editingPhone, editingEmail, hasUnsavedChanges, invoices])
  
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
      console.log('Opening PDF with original path:', pdfUrl)
      
      // Import and use our utility function to get a valid URL
      const { getValidPdfUrl } = await import('@/lib/pdfUtils')
      const validUrl = await getValidPdfUrl(pdfUrl)
      
      if (!validUrl) {
        throw new Error('לא ניתן היה לקבל קישור תקין לקובץ')
      }
      
      console.log('Using validated PDF URL:', validUrl)
      setCurrentPdfUrl(validUrl)
      setCurrentInvoiceNumber(invoiceNumber || `חשבונית ${invoiceId.substring(0, 8)}`)
      setIsPdfDialogOpen(true)
    } catch (error: any) {
      console.error('Error fetching PDF URL:', error)
      toast({
        title: "שגיאה",
        description: `אירעה שגיאה בטעינת קובץ ה-PDF: ${error.message || 'שגיאה לא ידועה'}`,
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
      setIsSubmitting(true)
      console.log('Updating phone for client:', clientId, 'to:', editingPhone.value)
      
      // Get current user
      const { data: authData } = await supabase.auth.getUser()
      if (!authData?.user?.id) {
        throw new Error("User not authenticated")
      }
      
      // Use direct update for simplicity and to avoid function overloading
      const { data: updateData, error: updateError } = await supabase
        .from("clients")
        .update({ 
          phone: editingPhone.value || null,
          updated_at: new Date().toISOString() 
        })
        .eq("id", clientId)
        .eq("user_id", authData.user.id)
        .select("id");
      
      if (updateError) {
        console.error('Error updating phone:', updateError)
        throw updateError
      }
      
      toast({
        title: "מספר טלפון עודכן",
        description: "מספר הטלפון עודכן בהצלחה"
      })
      
      // Update local state for all invoices with this client ID
      setInvoices(prev => prev.map(invoice => 
        invoice.client_id === clientId 
          ? { ...invoice, client_phone: editingPhone.value || '—' } 
          : invoice
      ))
      
      setEditingPhone(null)
      setHasUnsavedChanges(false)
      
      // Refresh invoices to ensure data consistency
      await refreshInvoices()
    } catch (error) {
      console.error('Error updating phone:', error)
      toast({
        title: "שגיאה",
        description: "אירעה שגיאה בעדכון מספר הטלפון",
        variant: "destructive"
      })
    } finally {
      setIsSubmitting(false)
    }
  }
  
  const saveEmailEdit = async (invoiceId: string, clientId: string | null) => {
    if (!editingEmail || !clientId) return
    
    try {
      setIsSubmitting(true)
      console.log('Updating email for client:', clientId, 'to:', editingEmail.value)
      
      // Get current user
      const { data: authData } = await supabase.auth.getUser()
      if (!authData?.user?.id) {
        throw new Error("User not authenticated")
      }
      
      // Use direct update for simplicity and to avoid function overloading
      const { data: updateData, error: updateError } = await supabase
        .from("clients")
        .update({ 
          email: editingEmail.value || null,
          updated_at: new Date().toISOString() 
        })
        .eq("id", clientId)
        .eq("user_id", authData.user.id)
        .select("id");
      
      if (updateError) {
        console.error('Error updating email:', updateError)
        throw updateError
      }
      
      toast({
        title: "כתובת אימייל עודכנה",
        description: "כתובת האימייל עודכנה בהצלחה"
      })
      
      // Update local state for all invoices with this client ID
      setInvoices(prev => prev.map(invoice => 
        invoice.client_id === clientId 
          ? { ...invoice, client_email: editingEmail.value || '—' } 
          : invoice
      ))
      
      setEditingEmail(null)
      setHasUnsavedChanges(false)
      
      // Refresh invoices to ensure data consistency
      await refreshInvoices()
    } catch (error) {
      console.error('Error updating email:', error)
      toast({
        title: "שגיאה",
        description: "אירעה שגיאה בעדכון כתובת האימייל",
        variant: "destructive"
      })
    } finally {
      setIsSubmitting(false)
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
  
  // Delete invoice(s) function
  const deleteInvoices = async () => {
    if (!itemsToDelete.length) return
    
    setIsSubmitting(true)
    try {
      // Use auth to ensure we have current user
      const { data: authData } = await supabase.auth.getUser()
      if (!authData?.user?.id) {
        throw new Error("User not authenticated")
      }

      // First, fetch the PDF paths for all invoices to be deleted
      const { data: invoicesData, error: fetchError } = await supabase
        .from("invoices")
        .select("id, pdf_url")
        .in("id", itemsToDelete)
        .eq("user_id", authData.user.id) // Security check
      
      if (fetchError) {
        console.error("Error fetching invoice data for deletion:", fetchError)
        throw fetchError
      }

      // Delete each invoice one by one to handle errors better
      let successCount = 0
      let errorCount = 0
      let pdfDeletedCount = 0
      
      for (const invoice of invoicesData || []) {
        // 1. Delete the PDF file if it exists
        if (invoice.pdf_url) {
          try {
            // invoice.pdf_url might be a full signed URL, or a raw path.
            // extractStoragePath will give you the actual key under the "invoices" bucket:
            const key = extractStoragePath(invoice.pdf_url)
            const { error: storageError } = await supabase.storage
              .from("invoices")
              .remove([key])
            
            if (storageError) {
              console.warn(`Failed deleting PDF ${key}:`, storageError)
            } else {
              console.log(`Deleted PDF ${key}`)
              pdfDeletedCount++
            }
          } catch (pdfError) {
            console.error(`Error deleting PDF for invoice ${invoice.id}:`, pdfError)
            // Continue with deletion even if PDF removal fails
          }
        }
        
        // 2. Delete the invoice record
        const { error } = await supabase
          .from("invoices")
          .delete()
          .eq("id", invoice.id)
          .eq("user_id", authData.user.id) // Make sure user owns this invoice
        
        if (error) {
          console.error(`Error deleting invoice ${invoice.id}:`, error)
          errorCount++
        } else {
          successCount++
        }
      }
      
      // Success message based on results
      if (successCount > 0) {
        toast({
          title: "נמחק בהצלחה",
          description: successCount === 1 
            ? `החשבונית נמחקה בהצלחה${pdfDeletedCount > 0 ? " (כולל קובץ PDF)" : ""}`
            : `${successCount} חשבוניות נמחקו בהצלחה${pdfDeletedCount > 0 ? ` (כולל ${pdfDeletedCount} קבצי PDF)` : ""}`,
          variant: "default"
        })
      }
      
      if (errorCount > 0) {
        toast({
          title: "שגיאה במחיקה",
          description: `לא ניתן היה למחוק ${errorCount} חשבוניות`,
          variant: "destructive"
        })
      }
      
      // Clear selection
      setSelectedInvoices([])
      
      // Refresh the list
      await refreshInvoices()
    } catch (error) {
      console.error("Error deleting invoices:", error)
      toast({
        title: "שגיאה במחיקה",
        description: "אירעה שגיאה במחיקת החשבוניות",
        variant: "destructive"
      })
    } finally {
      setIsSubmitting(false)
      setShowDeleteConfirm(false)
      setItemsToDelete([])
    }
  }
  
  // Show delete confirmation dialog
  const confirmDelete = (ids: string[]) => {
    setItemsToDelete(ids)
    setShowDeleteConfirm(true)
  }
  
  return (
    <PageTransition>
      <div className="space-y-6" dir="rtl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:gap-0">
          <h1 className="page-heading mb-0">חשבוניות</h1>
          <Button asChild>
            <Link href="/invoices/create" className="flex flex-row-reverse items-center">
              <Plus className="h-4 w-4 mr-2 ml-0" />
              חשבונית חדשה
            </Link>
          </Button>
        </div>
        
        <Card>
          <div className="p-3 sm:p-4 border-b">
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input 
                  placeholder="חיפוש חשבוניות..." 
                  className="pr-10 text-right w-full"
                  dir="rtl"
                  value={searchInputValue}
                  onChange={(e) => setSearchInputValue(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                <div className="flex-1 sm:flex-none min-w-[120px]">
                  <Select 
                    value={statusFilter}
                    onValueChange={setStatusFilter} 
                    dir="rtl"
                  >
                    <SelectTrigger className="w-full text-right">
                      <SelectValue placeholder="סטטוס" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">הכל</SelectItem>
                      <SelectItem value="open">פתוחה</SelectItem>
                      <SelectItem value="paid">שולם</SelectItem>
                      <SelectItem value="overdue">באיחור</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  variant="outline" 
                  className="flex flex-row-reverse items-center flex-shrink-0 flex-1 sm:flex-none"
                  onClick={() => {
                    setSearchInputValue("")
                    setStatusFilter("all")
                  }}
                >
                  <Filter className="h-4 w-4 mr-2 ml-0" />
                  נקה סינון
                </Button>
              </div>
            </div>
            
            {selectedInvoices.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="text-sm text-muted-foreground">
                  {selectedInvoices.length} חשבוניות נבחרו
                </span>
                <div className="flex flex-wrap gap-2 mt-1 sm:mt-0">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-destructive"
                    onClick={() => confirmDelete(selectedInvoices)}
                  >
                    <Trash2 className="h-4 w-4 ml-2" />
                    מחק
                  </Button>
                </div>
              </div>
            )}
          </div>
          
          <div className="overflow-x-auto relative w-full block touch-pan-x">
            {/* Desktop table layout */}
            <div className="hidden md:block w-full max-w-full">
              <table className="w-full border-collapse table-fixed" style={{ tableLayout: 'fixed', minWidth: '800px', maxWidth: '100%' }}>
                <thead>
                  <tr className="bg-muted/50">
                    <th className="p-2 text-right w-[4%]">
                      <Checkbox 
                        checked={selectedInvoices.length === filteredInvoices.length && filteredInvoices.length > 0}
                        onCheckedChange={toggleAllInvoices}
                      />
                    </th>
                    <th className="p-2 text-center w-[15%] text-sm font-medium">שם הלקוח</th>
                    <th className="p-2 text-center w-[10%] text-sm font-medium">מספר חשבונית</th>
                    <th className="p-2 text-center w-[12%] text-sm font-medium">טלפון</th>
                    <th className="p-2 text-center w-[17%] text-sm font-medium">אימייל</th>
                    <th className="p-2 text-center w-[10%] text-sm font-medium">קובץ PDF</th>
                    <th className="p-2 text-center w-[10%] text-sm font-medium">סכום</th>
                    <th className="p-2 text-center w-[12%] text-sm font-medium">תאריך הנפקה</th>
                    <th className="p-2 text-center w-[7%] text-sm font-medium">סטטוס</th>
                    <th className="p-2 text-center w-[5%] text-sm font-medium">פעולות</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="text-center py-6">
                        <div className="flex justify-center">
                          <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
                        </div>
                      </td>
                    </tr>
                  ) : filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="text-center py-6 text-muted-foreground">
                        לא נמצאו חשבוניות
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((invoice) => (
                      <tr 
                        key={invoice.id} 
                        className={`border-b hover:bg-muted/30 transition-all duration-150 hover:min-h-[90px] min-h-[65px] ${
                          invoice.status === "overdue" ? "bg-rose-50" :
                          invoice.status === "paid" ? "bg-green-50" : ""
                        }`}
                        style={{ transition: "all 0.3s ease" }}
                      >
                        <td className="p-2 text-right">
                          <Checkbox
                            checked={selectedInvoices.includes(invoice.id)}
                            onCheckedChange={() => toggleInvoice(invoice.id)}
                            className="mr-2"
                          />
                        </td>
                        <td className="p-2 text-center font-medium">
                          <TextWithOverflow>
                            {invoice.client_id ? (
                              <Link 
                                href={`/clients/${invoice.client_id}`}
                                className="hover:text-primary hover:underline transition-colors"
                              >
                                {invoice.client_name}
                              </Link>
                            ) : (
                              invoice.client_name
                            )}
                          </TextWithOverflow>
                        </td>
                        <td className="p-2 text-center">
                          <TextWithOverflow>
                            {invoice.number || '—'}
                          </TextWithOverflow>
                        </td>
                        <td className="p-2 text-center space-y-1">
                          {editingPhone && editingPhone.id === invoice.id ? (
                            <div ref={phoneInputRef} className="flex flex-col space-y-1 items-center mx-auto">
                              <Input
                                value={editingPhone.value}
                                onChange={(e) => handlePhoneChange(e.target.value)}
                                className="h-7 text-center w-full max-w-[120px]"
                                dir="rtl"
                                autoFocus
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
                              <TextWithOverflow>
                                {invoice.client_phone}
                              </TextWithOverflow>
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
                                className="h-7 text-center w-full max-w-[120px]"
                                dir="rtl"
                                autoFocus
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
                              <TextWithOverflow dir="ltr">
                                {invoice.client_email}
                              </TextWithOverflow>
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
                            className="flex items-center gap-1 mx-auto h-7 px-2 text-xs whitespace-normal"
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
                        <td className="p-2 text-center break-words whitespace-normal">
                          <Money amount={invoice.amount} />
                        </td>
                        <td className="p-2 text-center break-words whitespace-normal">
                          {formatDate(invoice.issue_date)}
                        </td>
                        <td className="p-2 text-center">
                          <span className={`inline-block px-2 py-1 rounded-full text-xs whitespace-normal ${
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
                        <td className="p-2 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => confirmDelete([invoice.id])}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            
            {/* For mobile: Card-based layout */}
            <div className="block md:hidden">
              {loading ? (
                <div className="flex justify-center py-6">
                  <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
                </div>
              ) : filteredInvoices.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  לא נמצאו חשבוניות
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 p-3">
                  {filteredInvoices.map((invoice) => (
                    <div 
                      key={invoice.id}
                      className={`border rounded-lg p-3 text-right ${
                        invoice.status === "overdue" ? "bg-rose-50 border-rose-200" :
                        invoice.status === "paid" ? "bg-green-50 border-green-200" : "bg-background"
                      }`}
                    >
                      <div className="flex flex-wrap justify-between items-start mb-3 gap-2">
                        <div className="flex-grow">
                          <h3 className="font-medium text-base break-words">{invoice.client_name}</h3>
                          <div className="flex items-center mt-1 gap-2">
                            <p className="text-sm text-muted-foreground">מספר:</p>
                            <p className="text-sm font-semibold">{invoice.number || '—'}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={selectedInvoices.includes(invoice.id)}
                            onCheckedChange={() => toggleInvoice(invoice.id)}
                            className="mr-2"
                          />
                          <span className={`inline-block px-2 py-1 rounded-full text-xs whitespace-normal ${
                            invoice.status === "paid"
                              ? "bg-green-100 text-green-700"
                              : invoice.status === "overdue"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-amber-100 text-amber-700"
                          }`}>
                            {invoice.status === "paid" 
                              ? "שולם" 
                              : invoice.status === "overdue"
                                ? "באיחור"
                                : "פתוחה"}
                          </span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3 mb-3">
                        <div>
                          <p className="text-xs text-muted-foreground">סכום</p>
                          <p className="text-sm font-medium break-words"><Money amount={invoice.amount} /></p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">תאריך לתשלום</p>
                          <p className="text-sm break-words">{formatDate(invoice.due_date)}</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 mb-3">
                        <div className="w-full">
                          <p className="text-xs text-muted-foreground">טלפון</p>
                          {editingPhone && editingPhone.id === invoice.id ? (
                            <div ref={phoneInputRef} className="flex flex-col space-y-1 items-start w-full">
                              <Input
                                value={editingPhone.value}
                                onChange={(e) => handlePhoneChange(e.target.value)}
                                className="h-7 text-right w-full"
                                dir="rtl"
                                autoFocus
                              />
                              <div className="flex justify-between w-full mt-1 gap-2">
                                <Button
                                  size="sm"
                                  className="h-6 px-2 text-xs flex-1"
                                  onClick={() => savePhoneEdit(invoice.id, invoice.client_id)}
                                  isLoading={isSubmitting}
                                >
                                  שמור
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-6 px-2 text-xs flex-1"
                                  onClick={() => setEditingPhone(null)}
                                >
                                  ביטול
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-1">
                              <p className="text-sm break-all overflow-hidden flex-grow" dir="ltr" style={{ wordBreak: 'break-word', hyphens: 'auto' }}>
                                {invoice.client_phone}
                              </p>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-5 w-5 p-0 flex-shrink-0"
                                onClick={() => startEditingPhone(invoice.id, invoice.client_phone)}
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                        <div className="w-full">
                          <p className="text-xs text-muted-foreground">אימייל</p>
                          {editingEmail && editingEmail.id === invoice.id ? (
                            <div ref={emailInputRef} className="flex flex-col space-y-1 items-start w-full">
                              <Input
                                value={editingEmail.value}
                                onChange={(e) => handleEmailChange(e.target.value)}
                                className="h-7 text-right w-full"
                                dir="rtl"
                                autoFocus
                              />
                              <div className="flex justify-between w-full mt-1 gap-2">
                                <Button
                                  size="sm"
                                  className="h-6 px-2 text-xs flex-1"
                                  onClick={() => saveEmailEdit(invoice.id, invoice.client_id)}
                                  isLoading={isSubmitting}
                                >
                                  שמור
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-6 px-2 text-xs flex-1"
                                  onClick={() => setEditingEmail(null)}
                                >
                                  ביטול
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-1">
                              <p className="text-sm break-all overflow-hidden flex-grow" dir="ltr" style={{ wordBreak: 'break-word', hyphens: 'auto' }}>
                                {invoice.client_email}
                              </p>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-5 w-5 p-0 flex-shrink-0"
                                onClick={() => startEditingEmail(invoice.id, invoice.client_email)}
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full mt-2"
                        onClick={() => openPdfDialog(
                          invoice.id, 
                          invoice.pdf_url, 
                          invoice.number || invoice.id.substring(0, 8)
                        )}
                      >
                        <Eye className="h-3 w-3 ml-2" />
                        צפייה בחשבונית
                      </Button>
                      
                      <div className="flex justify-between mt-3 border-t pt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive"
                          onClick={() => confirmDelete([invoice.id])}
                        >
                          <Trash2 className="h-4 w-4 ml-2" />
                          מחק
                        </Button>
                        
                        <Checkbox
                          checked={selectedInvoices.includes(invoice.id)}
                          onCheckedChange={() => toggleInvoice(invoice.id)}
                          className="ml-2"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>
        
        {/* PDF Viewer Dialog */}
        <Dialog open={isPdfDialogOpen} onOpenChange={setIsPdfDialogOpen}>
          <DialogContent className="max-w-4xl w-[90vw] max-h-[90vh] p-4 sm:p-6" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-right text-lg sm:text-xl">
                {currentInvoiceNumber}
              </DialogTitle>
            </DialogHeader>
            
            <div className="h-[50vh] sm:h-[60vh] overflow-auto bg-gray-100 rounded-md border">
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
            
            <DialogFooter className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 mt-4">
              <Button 
                onClick={handleDownloadPdf}
                className="flex gap-2 items-center w-full sm:w-auto"
              >
                <Download className="h-4 w-4" />
                להורדה
              </Button>
              <Button 
                onClick={handleSharePdf}
                className="flex gap-2 items-center w-full sm:w-auto"
              >
                <Share2 className="h-4 w-4" />
                לשיתוף
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        {/* Confirm Save Dialog */}
        <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <AlertDialogContent className="max-w-md w-[90vw]" dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>האם לשמור את השינויים?</AlertDialogTitle>
              <AlertDialogDescription>
                ביצעת שינויים שלא נשמרו. האם ברצונך לשמור את השינויים?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
              <AlertDialogCancel onClick={handleCancelSave} className="mt-0">ביטול</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmSave}>שמור</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        
        {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>האם אתה בטוח?</AlertDialogTitle>
              <AlertDialogDescription>
                {itemsToDelete.length === 1 
                  ? "פעולה זו תמחק לצמיתות את החשבונית הנבחרת ולא ניתן יהיה לשחזר אותה."
                  : `פעולה זו תמחק לצמיתות ${itemsToDelete.length} חשבוניות שנבחרו ולא ניתן יהיה לשחזר אותן.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row-reverse sm:justify-end gap-2">
              <AlertDialogCancel>ביטול</AlertDialogCancel>
              <AlertDialogAction
                onClick={deleteInvoices}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={isSubmitting}
              >
                {isSubmitting ? "מוחק..." : "כן, למחוק"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </PageTransition>
  )
}