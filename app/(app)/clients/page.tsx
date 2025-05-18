"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { PageTransition } from "@/components/ui/page-transition"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Search, Plus, Filter, MoreVertical, Trash2, Edit } from "lucide-react"
import Link from "next/link"
import { Money } from "@/components/ui/money"
import { supabase } from "@/lib/supabaseClient"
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

// Define interface for client with more details
interface Client {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  business_id: string | null;
  created_at: string;
  invoice_count?: number;
  open_invoice_count?: number;
  total_amount?: number;
}

// Text overflow component (copied from invoices page)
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

export default function ClientsPage() {
  const [selectedClients, setSelectedClients] = useState<string[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [filteredClients, setFilteredClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [searchInputValue, setSearchInputValue] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // State for edit mode
  const [editingPhone, setEditingPhone] = useState<{id: string, value: string} | null>(null)
  const [editingEmail, setEditingEmail] = useState<{id: string, value: string} | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [pendingSaveAction, setPendingSaveAction] = useState<{
    type: 'phone' | 'email',
    clientId: string
  } | null>(null)
  
  // State for delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [itemsToDelete, setItemsToDelete] = useState<string[]>([])
  
  // Refs for detecting outside clicks
  const phoneInputRef = useRef<HTMLDivElement>(null)
  const emailInputRef = useRef<HTMLDivElement>(null)
  
  // Fetch clients with useCallback
  const fetchClients = useCallback(async () => {
    setLoading(true)
    try {
      // Get clients data
      const { data: clientsData, error: clientsError } = await supabase
        .from("clients")
        .select("id, name, email, phone, business_id, created_at")
        .order("created_at", { ascending: false })
      
      if (clientsError) throw clientsError
      
      if (clientsData) {
        // For each client, get invoice counts and totals
        const clientsWithCounts = await Promise.all(
          clientsData.map(async (client) => {
            // Get total number of invoices
            const { count: invoiceCount, error: countError } = await supabase
              .from("invoices")
              .select("id", { count: "exact", head: true })
              .eq("client_id", client.id)
            
            // Get number of open invoices
            const { count: openInvoiceCount, error: openCountError } = await supabase
              .from("invoices")
              .select("id", { count: "exact", head: true })
              .eq("client_id", client.id)
              .eq("status", "open")
            
            // Get total amount of all invoices
            const { data: invoiceAmounts, error: amountError } = await supabase
              .from("invoices")
              .select("amount")
              .eq("client_id", client.id)
            
            const totalAmount = invoiceAmounts?.reduce((sum, inv) => sum + (inv.amount || 0), 0) || 0
            
            return {
              ...client,
              invoice_count: invoiceCount || 0,
              open_invoice_count: openInvoiceCount || 0,
              total_amount: totalAmount
            } as Client
          })
        )
        
        setClients(clientsWithCounts)
        setFilteredClients(clientsWithCounts)
      }
    } catch (error) {
      console.error("Error fetching clients:", error)
      toast({
        title: "שגיאה בטעינת נתונים",
        description: "לא ניתן לטעון את רשימת הלקוחות",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }, [])
  
  useEffect(() => {
    fetchClients()
  }, [fetchClients])
  
  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInputValue)
    }, 300)
    
    return () => clearTimeout(timer)
  }, [searchInputValue])
  
  // Use memo for filtering
  const filteredClientsMemo = useMemo(() => {
    if (!clients.length) return []
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return clients.filter(client => 
        (client.name && client.name.toLowerCase().includes(query)) ||
        (client.email && client.email.toLowerCase().includes(query)) ||
        (client.phone && client.phone.toLowerCase().includes(query)) ||
        (client.business_id && client.business_id.toLowerCase().includes(query))
      )
    }
    
    return clients
  }, [clients, searchQuery])
  
  // Update filtered clients when memo changes
  useEffect(() => {
    setFilteredClients(filteredClientsMemo)
  }, [filteredClientsMemo])
  
  const toggleClient = (clientId: string) => {
    setSelectedClients(prev => 
      prev.includes(clientId)
        ? prev.filter(id => id !== clientId)
        : [...prev, clientId]
    )
  }
  
  const toggleAllClients = () => {
    setSelectedClients(prev => 
      prev.length === filteredClients.length ? [] : filteredClients.map(client => client.id)
    )
  }
  
  // Delete client(s) function
  const deleteClients = async () => {
    if (!itemsToDelete.length) return
    
    setIsSubmitting(true)
    try {
      // Use auth to ensure we have current user
      const { data: authData } = await supabase.auth.getUser()
      if (!authData?.user?.id) {
        throw new Error("User not authenticated")
      }

      // Delete each client one by one to handle errors better
      let successCount = 0
      let errorCount = 0
      let invoiceConstraintErrors = 0
      
      for (const clientId of itemsToDelete) {
        const { error } = await supabase
          .from("clients")
          .delete()
          .eq("id", clientId)
          .eq("user_id", authData.user.id) // Make sure user owns this client
        
        if (error) {
          console.error(`Error deleting client ${clientId}:`, error)
          // Check if error is due to foreign key constraint
          if (error.message && error.message.includes('violates foreign key constraint')) {
            invoiceConstraintErrors++
          } else {
            errorCount++
          }
        } else {
          successCount++
        }
      }
      
      // Success message based on results
      if (successCount > 0) {
        toast({
          title: "נמחק בהצלחה",
          description: successCount === 1 
            ? "הלקוח נמחק בהצלחה"
            : `${successCount} לקוחות נמחקו בהצלחה`,
          variant: "default"
        })
      }
      
      if (invoiceConstraintErrors > 0) {
        toast({
          title: "לא ניתן למחוק",
          description: `${invoiceConstraintErrors} לקוחות לא ניתן למחוק כי קיימות חשבוניות המקושרות אליהם`,
          variant: "destructive"
        })
      }
      
      if (errorCount > 0) {
        toast({
          title: "שגיאה במחיקה",
          description: `לא ניתן היה למחוק ${errorCount} לקוחות`,
          variant: "destructive"
        })
      }
      
      // Clear selection
      setSelectedClients([])
      
      // Refresh the list
      fetchClients()
    } catch (error) {
      console.error("Error deleting clients:", error)
      toast({
        title: "שגיאה במחיקה",
        description: "אירעה שגיאה במחיקת הלקוחות",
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
  
  const savePhoneEdit = async (clientId: string) => {
    if (!editingPhone) return
    
    try {
      setIsSubmitting(true)
      console.log('Updating phone for client:', clientId, 'to:', editingPhone.value)
      
      // Get current user
      const { data: authData } = await supabase.auth.getUser()
      if (!authData?.user?.id) {
        throw new Error("User not authenticated")
      }
      
      // Use direct update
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
      
      // Update local state
      setClients(prev => prev.map(client => 
        client.id === clientId 
          ? { ...client, phone: editingPhone.value || null } 
          : client
      ))
      
      setEditingPhone(null)
      setHasUnsavedChanges(false)
      
      // Refresh clients
      await fetchClients()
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
  
  const saveEmailEdit = async (clientId: string) => {
    if (!editingEmail) return
    
    try {
      setIsSubmitting(true)
      console.log('Updating email for client:', clientId, 'to:', editingEmail.value)
      
      // Get current user
      const { data: authData } = await supabase.auth.getUser()
      if (!authData?.user?.id) {
        throw new Error("User not authenticated")
      }
      
      // Use direct update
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
      
      // Update local state
      setClients(prev => prev.map(client => 
        client.id === clientId 
          ? { ...client, email: editingEmail.value || null } 
          : client
      ))
      
      setEditingEmail(null)
      setHasUnsavedChanges(false)
      
      // Refresh clients
      await fetchClients()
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
        savePhoneEdit(pendingSaveAction.clientId)
      } else {
        saveEmailEdit(pendingSaveAction.clientId)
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
  
  // Add click outside handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (editingPhone && phoneInputRef.current && !phoneInputRef.current.contains(event.target as Node)) {
        if (hasUnsavedChanges) {
          setPendingSaveAction({
            type: 'phone',
            clientId: editingPhone.id
          })
          setShowConfirmDialog(true)
        } else {
          setEditingPhone(null)
        }
      } else if (editingEmail && emailInputRef.current && !emailInputRef.current.contains(event.target as Node)) {
        if (hasUnsavedChanges) {
          setPendingSaveAction({
            type: 'email',
            clientId: editingEmail.id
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
  }, [editingPhone, editingEmail, hasUnsavedChanges])
  
  return (
    <PageTransition>
      <div className="space-y-6" dir="rtl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:gap-0">
          <h1 className="page-heading mb-0">לקוחות</h1>
          <Button asChild>
            <Link href="/clients/create" className="flex flex-row-reverse items-center">
              <Plus className="h-4 w-4 mr-2 ml-0" />
              לקוח חדש
            </Link>
          </Button>
        </div>
        
        <Card>
          <div className="p-3 sm:p-4 border-b">
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input 
                  placeholder="חיפוש לקוחות..." 
                  className="pr-10 text-right w-full"
                  dir="rtl"
                  value={searchInputValue}
                  onChange={(e) => setSearchInputValue(e.target.value)}
                />
              </div>
              <Button 
                variant="outline" 
                className="flex flex-row-reverse items-center flex-shrink-0 flex-1 sm:flex-none"
                onClick={() => setSearchInputValue("")}
              >
                <Filter className="h-4 w-4 mr-2 ml-0" />
                נקה סינון
              </Button>
            </div>
            
            {selectedClients.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="text-sm text-muted-foreground">
                  {selectedClients.length} לקוחות נבחרו
                </span>
                <div className="flex flex-wrap gap-2 mt-1 sm:mt-0">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-destructive"
                    onClick={() => confirmDelete(selectedClients)}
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
                        checked={selectedClients.length === filteredClients.length && filteredClients.length > 0}
                        onCheckedChange={toggleAllClients}
                      />
                    </th>
                    <th className="p-2 text-center w-[18%] text-sm font-medium">שם הלקוח</th>
                    <th className="p-2 text-center w-[15%] text-sm font-medium">מספר עוסק/ת.ז/ח.פ</th>
                    <th className="p-2 text-center w-[12%] text-sm font-medium">טלפון</th>
                    <th className="p-2 text-center w-[15%] text-sm font-medium">אימייל</th>
                    <th className="p-2 text-center w-[10%] text-sm font-medium">חשבוניות</th>
                    <th className="p-2 text-center w-[10%] text-sm font-medium">פתוחות</th>
                    <th className="p-2 text-center w-[10%] text-sm font-medium">סה״כ חיובים</th>
                    <th className="p-2 text-center w-[6%] text-sm font-medium">פעולות</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="text-center py-6">
                        <div className="flex justify-center">
                          <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
                        </div>
                      </td>
                    </tr>
                  ) : filteredClients.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-6 text-muted-foreground">
                        לא נמצאו לקוחות
                      </td>
                    </tr>
                  ) : (
                    filteredClients.map((client) => (
                      <tr 
                        key={client.id} 
                        className="border-b hover:bg-muted/30 transition-all duration-150 hover:min-h-[90px] min-h-[65px]"
                        style={{ transition: "all 0.3s ease" }}
                      >
                        <td className="p-2 text-right">
                          <Checkbox
                            checked={selectedClients.includes(client.id)}
                            onCheckedChange={() => toggleClient(client.id)}
                            className="mr-2"
                          />
                        </td>
                        <td className="p-2 text-center">
                          <Link 
                            href={`/clients/${client.id}`}
                            className="font-medium hover:underline"
                          >
                            <TextWithOverflow>{client.name}</TextWithOverflow>
                          </Link>
                        </td>
                        <td className="p-2 text-center">
                          <TextWithOverflow>
                            {client.business_id || '—'}
                          </TextWithOverflow>
                        </td>
                        <td className="p-2 text-center space-y-1">
                          {editingPhone && editingPhone.id === client.id ? (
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
                                onClick={() => savePhoneEdit(client.id)}
                                disabled={isSubmitting}
                              >
                                שמור
                              </Button>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-1">
                              <TextWithOverflow>
                                {client.phone || '—'}
                              </TextWithOverflow>
                              <Button 
                                variant="secondary" 
                                size="sm"
                                className="h-5 px-2 bg-gray-100 hover:bg-gray-200 rounded-full text-xs"
                                onClick={() => startEditingPhone(client.id, client.phone || '')}
                              >
                                <Edit className="h-2.5 w-2.5 ml-1" />
                                עריכה
                              </Button>
                            </div>
                          )}
                        </td>
                        <td className="p-2 text-center space-y-1">
                          {editingEmail && editingEmail.id === client.id ? (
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
                                onClick={() => saveEmailEdit(client.id)}
                                disabled={isSubmitting}
                              >
                                שמור
                              </Button>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-1">
                              <TextWithOverflow dir="ltr">
                                {client.email || '—'}
                              </TextWithOverflow>
                              <Button 
                                variant="secondary" 
                                size="sm"
                                className="h-5 px-2 bg-gray-100 hover:bg-gray-200 rounded-full text-xs"
                                onClick={() => startEditingEmail(client.id, client.email || '')}
                              >
                                <Edit className="h-2.5 w-2.5 ml-1" />
                                עריכה
                              </Button>
                            </div>
                          )}
                        </td>
                        <td className="p-2 text-center break-words whitespace-normal">
                          <div className="flex items-center justify-center">
                            <span className="text-sm font-medium">
                              {client.invoice_count}
                            </span>
                          </div>
                        </td>
                        <td className="p-2 text-center break-words whitespace-normal">
                          <div className="flex items-center justify-center">
                            <span className={`text-sm font-medium ${client.open_invoice_count ? 'text-amber-600' : ''}`}>
                              {client.open_invoice_count}
                            </span>
                          </div>
                        </td>
                        <td className="p-2 text-center">
                          <Money amount={client.total_amount || 0} />
                        </td>
                        <td className="p-2 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => confirmDelete([client.id])}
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
              ) : filteredClients.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  לא נמצאו לקוחות
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 p-3">
                  {filteredClients.map((client) => (
                    <div 
                      key={client.id}
                      className="border rounded-lg p-3 text-right bg-background"
                    >
                      <div className="flex flex-wrap justify-between items-start mb-3 gap-2">
                        <div className="flex-grow">
                          <Link href={`/clients/${client.id}`}>
                            <h3 className="font-medium text-base break-words">{client.name}</h3>
                          </Link>
                          <div className="flex items-center mt-1 gap-2">
                            <p className="text-sm text-muted-foreground">מספר עוסק:</p>
                            <p className="text-sm">{client.business_id || '—'}</p>
                          </div>
                        </div>
                        <Checkbox
                          checked={selectedClients.includes(client.id)}
                          onCheckedChange={() => toggleClient(client.id)}
                          className="mr-2"
                        />
                      </div>
                      
                      <div className="grid grid-cols-3 gap-3 mb-3">
                        <div>
                          <p className="text-xs text-muted-foreground">חשבוניות</p>
                          <p className="text-sm font-medium break-words">{client.invoice_count}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">פתוחות</p>
                          <p className={`text-sm font-medium break-words ${client.open_invoice_count ? 'text-amber-600' : ''}`}>
                            {client.open_invoice_count}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">סה״כ חיובים</p>
                          <p className="text-sm break-words"><Money amount={client.total_amount || 0} /></p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 mb-3">
                        <div className="w-full">
                          <p className="text-xs text-muted-foreground">טלפון</p>
                          {editingPhone && editingPhone.id === client.id ? (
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
                                  onClick={() => savePhoneEdit(client.id)}
                                  disabled={isSubmitting}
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
                                {client.phone || '—'}
                              </p>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-5 w-5 p-0 flex-shrink-0"
                                onClick={() => startEditingPhone(client.id, client.phone || '')}
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                        <div className="w-full">
                          <p className="text-xs text-muted-foreground">אימייל</p>
                          {editingEmail && editingEmail.id === client.id ? (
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
                                  onClick={() => saveEmailEdit(client.id)}
                                  disabled={isSubmitting}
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
                                {client.email || '—'}
                              </p>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-5 w-5 p-0 flex-shrink-0"
                                onClick={() => startEditingEmail(client.id, client.email || '')}
                              >
                                <Edit className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex justify-end mt-3 border-t pt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive"
                          onClick={() => confirmDelete([client.id])}
                        >
                          <Trash2 className="h-4 w-4 ml-2" />
                          מחק
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>
        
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
                  ? "פעולה זו תמחק לצמיתות את הלקוח הנבחר ולא ניתן יהיה לשחזר אותו."
                  : `פעולה זו תמחק לצמיתות ${itemsToDelete.length} לקוחות שנבחרו ולא ניתן יהיה לשחזר אותם.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row-reverse sm:justify-end gap-2">
              <AlertDialogCancel>ביטול</AlertDialogCancel>
              <AlertDialogAction
                onClick={deleteClients}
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