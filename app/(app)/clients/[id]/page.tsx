"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { PageTransition } from "@/components/ui/page-transition"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowRight, Edit, FileText, Trash2 } from "lucide-react"
import { supabase } from "@/lib/supabaseClient"
import { toast } from '@/hooks/use-toast'
import { Money } from "@/components/ui/money"
import Link from "next/link"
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

interface Client {
  id: string
  name: string
  email: string | null
  phone: string | null
  business_id: string | null
  created_at: string
  updated_at: string | null
}

interface Invoice {
  id: string
  number: string | null
  amount: number
  issue_date: string
  due_date: string
  status: string
  pdf_url: string | null
}

interface ClientStats {
  totalInvoices: number
  openInvoices: number
  totalAmount: number
  averagePaymentTime: number | null
  overdueInvoices: number
}

export default function ClientDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const [client, setClient] = useState<Client | null>(null)
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [stats, setStats] = useState<ClientStats>({
    totalInvoices: 0,
    openInvoices: 0,
    totalAmount: 0,
    averagePaymentTime: null,
    overdueInvoices: 0
  })
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  
  // Format date in DD.MM.YYYY format for Hebrew locale
  const formatDate = (dateString: string) => {
    if (!dateString) return ""
    const date = new Date(dateString)
    return date.toLocaleDateString("he-IL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    })
  }
  
  // Fetch client data
  useEffect(() => {
    // Ensure we have a client ID
    const clientId = params?.id || '';
    if (!clientId) {
      setLoading(false);
      return;
    }
    
    const fetchClientData = async () => {
      setLoading(true);
      try {
        // Fetch client details
        const { data: clientData, error: clientError } = await supabase
          .from("clients")
          .select("*")
          .eq("id", clientId)
          .single();
          
        if (clientError) throw clientError;
        
        if (clientData) {
          setClient(clientData);
          
          // Fetch client invoices
          const { data: invoiceData, error: invoiceError } = await supabase
            .from("invoices")
            .select("id, number, amount, issue_date, due_date, status, pdf_url, created_at")
            .eq("client_id", clientId)
            .order("issue_date", { ascending: false });
            
          if (invoiceError) throw invoiceError;
          
          if (invoiceData) {
            setInvoices(invoiceData);
            
            // Calculate statistics
            const openInvoices = invoiceData.filter(inv => inv.status === "open").length;
            const overdueInvoices = invoiceData.filter(inv => inv.status === "overdue").length;
            const totalAmount = invoiceData.reduce((sum, inv) => sum + inv.amount, 0);
            
            // Average payment time calculation (if we had payment data)
            // This would normally use payment dates but for now we'll leave it as null
            
            setStats({
              totalInvoices: invoiceData.length,
              openInvoices,
              totalAmount,
              averagePaymentTime: null,
              overdueInvoices
            });
          }
        }
      } catch (error) {
        console.error("Error fetching client data:", error);
        toast({
          title: "שגיאה בטעינת נתונים",
          description: "לא ניתן לטעון את פרטי הלקוח",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchClientData();
  }, [params?.id]);
  
  // Handle client deletion
  const handleDeleteClient = async () => {
    if (!client) return
    
    setIsSubmitting(true)
    try {
      // Check if client has invoices
      if (stats.totalInvoices > 0) {
        toast({
          title: "לא ניתן למחוק",
          description: "לא ניתן למחוק לקוח עם חשבוניות קיימות",
          variant: "destructive"
        })
        setShowDeleteConfirm(false)
        return
      }
      
      // Get current user
      const { data: authData } = await supabase.auth.getUser()
      if (!authData?.user?.id) {
        throw new Error("User not authenticated")
      }
      
      // Delete client
      const { error } = await supabase
        .from("clients")
        .delete()
        .eq("id", client.id)
        .eq("user_id", authData.user.id)
      
      if (error) throw error
      
      toast({
        title: "לקוח נמחק",
        description: "הלקוח נמחק בהצלחה"
      })
      
      // Navigate back to clients list
      router.push("/clients")
    } catch (error) {
      console.error("Error deleting client:", error)
      toast({
        title: "שגיאה במחיקה",
        description: "אירעה שגיאה במחיקת הלקוח",
        variant: "destructive"
      })
    } finally {
      setIsSubmitting(false)
      setShowDeleteConfirm(false)
    }
  }
  
  return (
    <PageTransition>
      <div className="space-y-6" dir="rtl">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div>
          </div>
        ) : client ? (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="flex items-center gap-1"
                  onClick={() => router.back()}
                >
                  <ArrowRight className="h-4 w-4" />
                  חזרה
                </Button>
                <h1 className="page-heading mb-0">{client.name}</h1>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline"
                  asChild
                >
                  <Link href={`/clients/${client.id}/edit`}>
                    <Edit className="h-4 w-4 ml-2" />
                    ערוך
                  </Link>
                </Button>
                <Button 
                  variant="outline" 
                  className="text-destructive"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={stats.totalInvoices > 0}
                >
                  <Trash2 className="h-4 w-4 ml-2" />
                  מחק
                </Button>
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Client Information */}
              <Card className="p-6 lg:col-span-1">
                <h2 className="text-xl font-semibold mb-4">פרטי לקוח</h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">מספר עוסק/ת.ז/ח.פ</p>
                    <p className="font-medium">{client.business_id || '—'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">טלפון</p>
                    <p className="font-medium">{client.phone || '—'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">אימייל</p>
                    <p className="font-medium" dir="ltr">{client.email || '—'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">נוצר בתאריך</p>
                    <p className="font-medium">{formatDate(client.created_at)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">עודכן לאחרונה</p>
                    <p className="font-medium">{client.updated_at ? formatDate(client.updated_at) : '—'}</p>
                  </div>
                </div>
              </Card>
              
              {/* Client Statistics */}
              <Card className="p-6 lg:col-span-2">
                <h2 className="text-xl font-semibold mb-4">סטטיסטיקות</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <div className="bg-muted/30 p-4 rounded-lg">
                    <p className="text-sm text-muted-foreground">סה״כ חשבוניות</p>
                    <p className="text-2xl font-semibold mt-1">{stats.totalInvoices}</p>
                  </div>
                  <div className="bg-muted/30 p-4 rounded-lg">
                    <p className="text-sm text-muted-foreground">חשבוניות פתוחות</p>
                    <p className={`text-2xl font-semibold mt-1 ${stats.openInvoices > 0 ? 'text-amber-600' : ''}`}>
                      {stats.openInvoices}
                    </p>
                  </div>
                  <div className="bg-muted/30 p-4 rounded-lg">
                    <p className="text-sm text-muted-foreground">סה״כ חיובים</p>
                    <p className="text-2xl font-semibold mt-1"><Money amount={stats.totalAmount} /></p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-muted/30 p-4 rounded-lg">
                    <p className="text-sm text-muted-foreground">זמן תשלום ממוצע</p>
                    <p className="text-2xl font-semibold mt-1">{stats.averagePaymentTime ? `${stats.averagePaymentTime} ימים` : '—'}</p>
                  </div>
                  <div className="bg-muted/30 p-4 rounded-lg">
                    <p className="text-sm text-muted-foreground">חשבוניות באיחור</p>
                    <p className={`text-2xl font-semibold mt-1 ${stats.overdueInvoices > 0 ? 'text-rose-600' : ''}`}>
                      {stats.overdueInvoices}
                    </p>
                  </div>
                </div>
              </Card>
              
              {/* Client Invoices */}
              <Card className="p-6 lg:col-span-3">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">חשבוניות הלקוח</h2>
                  <Button 
                    asChild
                    variant="outline"
                  >
                    <Link href={`/invoices/create?clientId=${client.id}`}>
                      <FileText className="h-4 w-4 ml-2" />
                      חשבונית חדשה
                    </Link>
                  </Button>
                </div>
                
                {invoices.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    אין חשבוניות ללקוח זה
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-right p-2 font-medium">מספר</th>
                          <th className="text-right p-2 font-medium">תאריך</th>
                          <th className="text-right p-2 font-medium">סכום</th>
                          <th className="text-right p-2 font-medium">תאריך לתשלום</th>
                          <th className="text-right p-2 font-medium">סטטוס</th>
                          <th className="text-center p-2 font-medium">פעולות</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoices.map((invoice) => (
                          <tr key={invoice.id} className="border-b hover:bg-muted/30">
                            <td className="p-2">{invoice.number || '—'}</td>
                            <td className="p-2">{formatDate(invoice.issue_date)}</td>
                            <td className="p-2"><Money amount={invoice.amount} /></td>
                            <td className="p-2">{formatDate(invoice.due_date)}</td>
                            <td className="p-2">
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
                            <td className="p-2 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                asChild
                              >
                                <Link href={`/invoices/${invoice.id}`}>
                                  <FileText className="h-4 w-4" />
                                </Link>
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>
            
            {/* Delete Confirmation Dialog */}
            <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
              <AlertDialogContent dir="rtl">
                <AlertDialogHeader>
                  <AlertDialogTitle>האם אתה בטוח?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {stats.totalInvoices > 0
                      ? "לא ניתן למחוק לקוח עם חשבוניות קיימות"
                      : "פעולה זו תמחק לצמיתות את הלקוח ולא ניתן יהיה לשחזר אותו"}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="flex-row-reverse sm:justify-end gap-2">
                  <AlertDialogCancel>ביטול</AlertDialogCancel>
                  {stats.totalInvoices === 0 && (
                    <AlertDialogAction
                      onClick={handleDeleteClient}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "מוחק..." : "כן, למחוק"}
                    </AlertDialogAction>
                  )}
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-muted-foreground">לקוח לא נמצא</p>
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => router.push("/clients")}
            >
              חזרה לרשימת הלקוחות
            </Button>
          </div>
        )}
      </div>
    </PageTransition>
  )
} 