"use client"

import { useState, useEffect } from "react"
import { PageTransition } from "@/components/ui/page-transition"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Search, Plus, Filter, MoreVertical } from "lucide-react"
import Link from "next/link"
import { Money } from "@/components/ui/money"
import { supabase } from "@/lib/supabaseClient"

export default function InvoicesPage() {
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([])
  const [invoices, setInvoices] = useState<any[]>([])
  
  useEffect(() => {
    const fetchInvoices = async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("id, client_id, number, amount, issue_date, due_date, status")
        .order("created_at", { ascending: false })
      if (data) setInvoices(data)
    }
    fetchInvoices()
  }, [])
  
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
  
  return (
    <PageTransition>
      <div className="space-y-6" dir="rtl">
        <div className="flex justify-between items-center">
          <h1 className="page-heading mb-0">חשבוניות</h1>
          <Button asChild>
            <Link href="/invoices/add-multistep" className="flex flex-row-reverse items-center">
              <Plus className="h-4 w-4 mr-2 ml-0" />
              חשבונית חדשה
            </Link>
          </Button>
        </div>
        
        <Card>
          <div className="p-4 border-b">
            <div className="flex gap-4 mb-4">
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
              <div className="flex items-center gap-4">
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
            <table className="w-full" dir="rtl">
              <thead>
                <tr className="border-b text-right">
                  <th className="p-4 font-medium text-right">
                    <Checkbox
                      checked={selectedInvoices.length === invoices.length}
                      onCheckedChange={toggleAllInvoices}
                    />
                  </th>
                  <th className="p-4 font-medium text-right">מספר</th>
                  <th className="p-4 font-medium text-right">לקוח</th>
                  <th className="p-4 font-medium text-right">סכום</th>
                  <th className="p-4 font-medium text-right">תאריך הוצאה</th>
                  <th className="p-4 font-medium text-right">תאריך לתשלום</th>
                  <th className="p-4 font-medium text-right">סטטוס</th>
                  <th className="p-4 font-medium text-right"></th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr 
                    key={invoice.id} 
                    className={`border-b hover:bg-muted/50 transition-colors text-right ${
                      invoice.status === "overdue" ? "bg-rose-50" :
                      invoice.status === "paid" ? "bg-green-50" : ""
                    }`}
                  >
                    <td className="p-4 text-right">
                      <Checkbox
                        checked={selectedInvoices.includes(invoice.id)}
                        onCheckedChange={() => toggleInvoice(invoice.id)}
                      />
                    </td>
                    <td className="p-4 text-right">
                      <Link 
                        href={`/invoices/${invoice.id}`}
                        className="font-medium hover:underline"
                      >
                        {invoice.number || invoice.id}
                      </Link>
                    </td>
                    <td className="p-4 text-right">{invoice.client_id}</td>
                    <td className="p-4 text-right">
                      <Money amount={invoice.amount} />
                    </td>
                    <td className="p-4 text-right">
                      {formatDate(invoice.issue_date)}
                    </td>
                    <td className="p-4 text-right">
                      {formatDate(invoice.due_date)}
                    </td>
                    <td className="p-4 text-right">
                      <span className={`px-2 py-1 rounded-full text-xs ${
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
                    <td className="p-4 text-right">
                      <Button variant="ghost" size="icon">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </PageTransition>
  )}