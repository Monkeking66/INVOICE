// src/app/clients/[id]/page.tsx

"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageTransition } from "@/components/ui/page-transition";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import {
  ArrowRight,
  Edit,
  FileText,
  Trash2,
  Clock,
  Banknote,
  Eye,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { toast } from "@/hooks/use-toast";
import { Money } from "@/components/ui/money";
import { getValidPdfUrl, extractStoragePath } from "@/lib/pdfUtils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Client {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  business_id: string | null;
  created_at: string;
  updated_at: string | null;
}

interface Invoice {
  id: string;
  number: string | null;
  amount: number;
  issue_date: string;
  due_date: string;
  status: string;
  pdf_url: string | null;
}

interface ClientStats {
  totalInvoices: number;
  openInvoices: number;
  totalAmount: number;
  averagePaymentTime: number | null;
  overdueInvoices: number;
}

export default function ClientDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [client, setClient] = useState<Client | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [stats, setStats] = useState<ClientStats>({
    totalInvoices: 0,
    openInvoices: 0,
    totalAmount: 0,
    averagePaymentTime: null,
    overdueInvoices: 0,
  });
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "invoices">("info");

  // PDF viewer
  const [isPdfDialogOpen, setIsPdfDialogOpen] = useState(false);
  const [currentPdfUrl, setCurrentPdfUrl] = useState<string | null>(null);
  const [currentInvoiceNumber, setCurrentInvoiceNumber] = useState("");

  // Selection for deletion
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [itemsToDelete, setItemsToDelete] = useState<string[]>([]);

  // Format date
  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("he-IL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

  // Fetch client & invoices
  useEffect(() => {
    const clientId = params?.id;
    if (!clientId) {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const { data: c, error: ce } = await supabase
          .from("clients")
          .select("*")
          .eq("id", clientId)
          .single();
        if (ce) throw ce;
        setClient(c);
        const { data: invs, error: ie } = await supabase
          .from("invoices")
          .select(
            "id, number, amount, issue_date, due_date, status, pdf_url, created_at"
          )
          .eq("client_id", clientId)
          .order("issue_date", { ascending: false });
        if (ie) throw ie;
        setInvoices(invs || []);
        const open = invs?.filter((i) => i.status === "open").length || 0;
        const overdue = invs?.filter((i) => i.status === "overdue").length || 0;
        const total = invs?.reduce((sum, i) => sum + i.amount, 0) || 0;
        setStats({
          totalInvoices: invs?.length || 0,
          openInvoices: open,
          totalAmount: total,
          averagePaymentTime: null,
          overdueInvoices: overdue,
        });
      } catch (e) {
        console.error(e);
        toast({
          title: "שגיאה בטעינת נתונים",
          description: "לא ניתן לטעון את פרטי הלקוח",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [params?.id]);

  // Open PDF dialog
  const openPdfDialog = async (
    invoiceId: string,
    pdfUrl: string | null,
    invoiceNumber: string
  ) => {
    if (!pdfUrl) {
      toast({
        title: "אין קובץ PDF",
        description: "לא נמצא קובץ מצורף",
        variant: "destructive",
      });
      return;
    }
    try {
      const valid = await getValidPdfUrl(pdfUrl);
      if (!valid) throw new Error("Invalid URL");
      setCurrentPdfUrl(valid);
      setCurrentInvoiceNumber(invoiceNumber);
      setIsPdfDialogOpen(true);
    } catch (e: any) {
      console.error(e);
      toast({
        title: "שגיאה",
        description: e.message || "שגיאה לא ידועה",
        variant: "destructive",
      });
    }
  };

  // Select invoices
  const toggleInvoice = (id: string) =>
    setSelectedInvoices((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  const toggleAllInvoices = (checked: boolean) =>
    setSelectedInvoices(checked ? invoices.map((i) => i.id) : []);

  // Confirm delete
  const confirmDelete = (ids: string[]) => {
    setItemsToDelete(ids);
    setShowDeleteConfirm(true);
  };

  // Delete invoices
  const deleteInvoices = async () => {
    if (!itemsToDelete.length) return;
    setIsSubmitting(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth?.user?.id) throw new Error("Not authenticated");

      const { data: invs, error: fe } = await supabase
        .from("invoices")
        .select("id, pdf_url")
        .in("id", itemsToDelete)
        .eq("user_id", auth.user.id);
      if (fe) throw fe;

      let success = 0,
        errors = 0,
        pdfDel = 0;
      for (const inv of invs || []) {
        if (inv.pdf_url) {
          try {
            const key = extractStoragePath(inv.pdf_url);
            const { error: re } = await supabase
              .storage.from("invoices")
              .remove([key]);
            if (!re) pdfDel++;
          } catch {}
        }
        const { error: de } = await supabase
          .from("invoices")
          .delete()
          .eq("id", inv.id)
          .eq("user_id", auth.user.id);
        de ? errors++ : success++;
      }

      if (success)
        toast({
          title: "נמחק בהצלחה",
          description: `${success} חשבוניות נמחקו${pdfDel ? `, כולל ${pdfDel} PDF` : ""}`,
        });
      if (errors)
        toast({
          title: "שגיאה במחיקה",
          description: `${errors} נכשלו`,
          variant: "destructive",
        });

      // Refresh
      const clientId = params!.id!;
      await Promise.all([
        supabase.auth.getUser(), // re-auth if needed
        supabase
          .from("invoices")
          .select("*")
          .eq("client_id", clientId)
          .order("issue_date", { ascending: false }),
      ]).then(([, invs2]) => {
        setInvoices(invs2.data || []);
      });
      setSelectedInvoices([]);
    } catch (e) {
      console.error(e);
      toast({
        title: "שגיאה במחיקה",
        description: "מחיקה נכשלה",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      setShowDeleteConfirm(false);
      setItemsToDelete([]);
    }
  };

  // Delete client
  const handleDeleteClient = async () => {
    if (!client) return;
    setIsSubmitting(true);
    try {
      if (stats.totalInvoices > 0) {
        toast({
          title: "לא ניתן למחוק",
          description: "לקוח עם חשבוניות לא נמחק",
          variant: "destructive",
        });
        return;
      }
      const { data: auth } = await supabase.auth.getUser();
      if (!auth?.user?.id) throw new Error("Not auth");

      const { error } = await supabase
        .from("clients")
        .delete()
        .eq("id", client.id)
        .eq("user_id", auth.user.id);
      if (error) throw error;

      toast({ title: "לקוח נמחק", description: "הלקוח נמחק בהצלחה" });
      router.push("/clients");
    } catch (e) {
      console.error(e);
      toast({
        title: "שגיאה במחיקה",
        description: "מחיקת הלקוח נכשלה",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      setShowDeleteConfirm(false);
    }
  };

  return (
    <PageTransition>
      <div className="space-y-6" dir="rtl">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : client ? (
          <>
            {/* Header */}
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
                <Button variant="outline" asChild>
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

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              {/* Total Invoices */}
              <Card className="p-5 border border-muted/20 shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">סה״כ חשבוניות</p>
                    <p className="text-2xl font-bold">{stats.totalInvoices}</p>
                  </div>
                  <div className="bg-primary/10 p-3 rounded-full">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>
                </div>
              </Card>

              {/* Open Invoices */}
              <Card className="p-5 border border-muted/20 shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">חשבוניות פתוחות</p>
                    <p
                      className={`text-2xl font-bold ${
                        stats.openInvoices > 0 ? "text-amber-600" : ""
                      }`}
                    >
                      {stats.openInvoices}
                    </p>
                  </div>
                  <div className="bg-amber-100 p-3 rounded-full">
                    <Clock className="h-6 w-6 text-amber-600" />
                  </div>
                </div>
              </Card>

              {/* Total Amount */}
              <Card className="p-5 border border-muted/20 shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">סה״כ חיובים</p>
                    <p className="text-2xl font-bold">
                      <Money amount={stats.totalAmount} />
                    </p>
                  </div>
                  <div className="bg-green-100 p-3 rounded-full">
                    <Banknote className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </Card>

              {/* Overdue Invoices */}
              <Card className="p-5 border border-muted/20 shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      חשבוניות באיחור
                    </p>
                    <p
                      className={`text-2xl font-bold ${
                        stats.overdueInvoices > 0 ? "text-rose-600" : ""
                      }`}
                    >
                      {stats.overdueInvoices}
                    </p>
                  </div>
                  <div className="bg-rose-100 p-3 rounded-full">
                    <Clock className="h-6 w-6 text-rose-600" />
                  </div>
                </div>
              </Card>
            </div>

            {/* Tabs */}
            <div className="flex border-b mb-6">
              <button
                className={`py-2 px-4 ${
                  activeTab === "info"
                    ? "border-b-2 border-primary font-medium"
                    : "text-muted-foreground"
                }`}
                onClick={() => setActiveTab("info")}
              >
                פרטי לקוח
              </button>
              <button
                className={`py-2 px-4 ${
                  activeTab === "invoices"
                    ? "border-b-2 border-primary font-medium"
                    : "text-muted-foreground"
                }`}
                onClick={() => setActiveTab("invoices")}
              >
                חשבוניות ({stats.totalInvoices})
              </button>
            </div>

            {/* Content */}
            {activeTab === "info" ? (
              <Card className="border border-muted/20 shadow-sm overflow-hidden">
                <div className="border-b bg-muted/5 px-6 py-4">
                  <h2 className="text-xl font-semibold">פרטי לקוח</h2>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Name */}
                    <div className="bg-gray-50 p-4 rounded border shadow-sm">
                      <p className="text-xs text-muted-foreground mb-1">
                        שם הלקוח
                      </p>
                      <p className="font-medium text-lg">{client.name}</p>
                    </div>
                    {/* Business ID */}
                    <div className="bg-gray-50 p-4 rounded border shadow-sm">
                      <p className="text-xs text-muted-foreground mb-1">
                        עוסק/ח.פ/ת.ז
                      </p>
                      <p className="font-medium text-lg">
                        {client.business_id || "—"}
                      </p>
                    </div>
                    {/* Phone */}
                    <div className="bg-gray-50 p-4 rounded border shadow-sm">
                      <p className="text-xs text-muted-foreground mb-1">
                        טלפון
                      </p>
                      <p className="font-medium text-lg">{client.phone || "—"}</p>
                    </div>
                    {/* Email */}
                    <div className="bg-gray-50 p-4 rounded border shadow-sm">
                      <p className="text-xs text-muted-foreground mb-1">
                        אימייל
                      </p>
                      <p className="font-medium text-lg" dir="ltr">
                        {client.email || "—"}
                      </p>
                    </div>
                    {/* Created */}
                    <div className="bg-gray-50 p-4 rounded border shadow-sm">
                      <p className="text-xs text-muted-foreground mb-1">
                        נוצר בתאריך
                      </p>
                      <p className="font-medium text-lg">
                        {formatDate(client.created_at)}
                      </p>
                    </div>
                    {/* Updated */}
                    <div className="bg-gray-50 p-4 rounded border shadow-sm">
                      <p className="text-xs text-muted-foreground mb-1">
                        עודכן לאחרונה
                      </p>
                      <p className="font-medium text-lg">
                        {client.updated_at
                          ? formatDate(client.updated_at)
                          : "—"}
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="border border-muted/20 shadow-sm overflow-hidden">
                <div className="p-4 border-b bg-muted/5 flex justify-between">
                  <h3 className="text-lg font-semibold">חשבוניות</h3>
                  <div className="flex gap-2">
                    {selectedInvoices.length > 0 && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => confirmDelete(selectedInvoices)}
                      >
                        <Trash2 className="h-4 w-4 ml-2" />
                        מחק
                      </Button>
                    )}
                    <Button size="sm" asChild>
                      <Link href={`/invoices/new?client=${client.id}`}>
                        צור חשבונית חדשה
                      </Link>
                    </Button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full table-fixed min-w-[800px]">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="p-2 w-[4%] text-right">
                          <Checkbox
                            checked={
                              selectedInvoices.length === invoices.length &&
                              invoices.length > 0
                            }
                            onCheckedChange={toggleAllInvoices}
                          />
                        </th>
                        <th className="p-2 w-[15%] text-sm text-center">
                          מספר חשבונית
                        </th>
                        <th className="p-2 w-[10%] text-sm text-center">
                          תאריך הנפקה
                        </th>
                        <th className="p-2 w-[12%] text-sm text-center">
                          סכום
                        </th>
                        <th className="p-2 w-[17%] text-sm text-center">
                          תאריך לתשלום
                        </th>
                        <th className="p-2 w-[10%] text-sm text-center">
                          קובץ PDF
                        </th>
                        <th className="p-2 w-[7%] text-sm text-center">
                          סטטוס
                        </th>
                        <th className="p-2 w-[5%] text-sm text-center">
                          פעולות
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={8} className="text-center py-6">
                            <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full mx-auto" />
                          </td>
                        </tr>
                      ) : invoices.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-6">
                            אין חשבוניות
                          </td>
                        </tr>
                      ) : (
                        invoices.map((inv) => (
                          <tr
                            key={inv.id}
                            className={`border-b hover:bg-muted/30 transition min-h-[65px] ${
                              inv.status === "overdue"
                                ? "bg-rose-50"
                                : inv.status === "paid"
                                ? "bg-green-50"
                                : ""
                            }`}
                          >
                            <td className="p-2 text-right">
                              <Checkbox
                                checked={selectedInvoices.includes(inv.id)}
                                onCheckedChange={() => toggleInvoice(inv.id)}
                              />
                            </td>
                            <td className="p-2 text-center font-medium">
                              <Link
                                href={`/invoices/${inv.id}`}
                                className="hover:underline text-primary"
                              >
                                {inv.number || "—"}
                              </Link>
                            </td>
                            <td className="p-2 text-center">
                              {formatDate(inv.issue_date)}
                            </td>
                            <td className="p-2 text-center">
                              <Money amount={inv.amount} />
                            </td>
                            <td className="p-2 text-center">
                              {formatDate(inv.due_date)}
                            </td>
                            <td className="p-2 text-center">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  openPdfDialog(
                                    inv.id,
                                    inv.pdf_url,
                                    inv.number || inv.id.slice(0, 8)
                                  )
                                }
                              >
                                <Eye className="h-4 w-4 ml-1" />
                                צפה
                              </Button>
                            </td>
                            <td className="p-2 text-center">
                              <span
                                className={`px-2 py-1 rounded-full text-xs ${
                                  inv.status === "paid"
                                    ? "bg-green-50 text-green-700"
                                    : inv.status === "overdue"
                                    ? "bg-rose-50 text-rose-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {inv.status === "paid"
                                  ? "שולם"
                                  : inv.status === "overdue"
                                  ? "באיחור"
                                  : "פתוחה"}
                              </span>
                            </td>
                            <td className="p-2 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => confirmDelete([inv.id])}
                              >
                                <Trash2 />
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* Delete Confirmation */}
            <AlertDialog
              open={showDeleteConfirm}
              onOpenChange={() => setShowDeleteConfirm(false)}
            >
              <AlertDialogContent dir="rtl">
                <AlertDialogHeader>
                  <AlertDialogTitle>האם אתה בטוח?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {itemsToDelete.length
                      ? itemsToDelete.length === 1
                        ? "תיזהר, זה ימחק חשבונית אחת."
                        : `תיזהר, זה ימחק ${itemsToDelete.length} חשבוניות.`
                      : "תיזהר, זה ימחק לקוח."}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="flex-row-reverse gap-2">
                  <AlertDialogCancel>ביטול</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground"
                    onClick={
                      itemsToDelete.length ? deleteInvoices : handleDeleteClient
                    }
                    isLoading={isSubmitting}
                  >
                    כן, מחיקה
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* PDF Viewer */}
            <Dialog
              open={isPdfDialogOpen}
              onOpenChange={setIsPdfDialogOpen}
            >
              <DialogContent
                className="max-w-4xl w-[90vw] max-h-[90vh] p-4"
                dir="rtl"
              >
                <DialogHeader>
                  <DialogTitle>{currentInvoiceNumber}</DialogTitle>
                </DialogHeader>
                <div className="h-[60vh] overflow-auto bg-gray-100 rounded">
                  {currentPdfUrl ? (
                    <iframe
                      src={`${currentPdfUrl}#toolbar=0`}
                      className="w-full h-full"
                      title="PDF Preview"
                    />
                  ) : (
                    <p className="text-center py-6">אין PDF להצגה</p>
                  )}
                </div>
              </DialogContent>
            </Dialog>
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
  );
}
