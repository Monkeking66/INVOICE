"use client"

import { useState, useEffect } from "react"
import { PageTransition } from "@/components/ui/page-transition"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Money } from "@/components/ui/money"
import { BarChart3, ArrowUpRight, ArrowDownRight, Clock, ArrowRight, Banknote, FileText, Users, Plus } from "lucide-react"
import Link from "next/link"
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts"
import { supabase } from "@/lib/supabaseClient"

type Invoice = {
  id: string;
  client_id: string;
  number: string;
  amount: number;
  issue_date: string;
  due_date: string;
  status: string;
  client: string;
};
type Client = {
  id: string;
  name: string;
};

export default function DashboardPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      // Fetch invoices with client info
      const { data: invoicesData, error: invoicesError } = await supabase
        .from("invoices")
        .select("id, client_id, number, amount, issue_date, due_date, status")
        .order("created_at", { ascending: false })
      const { data: clientsData, error: clientsError } = await supabase
        .from("clients")
        .select("id, name")
      if (invoicesData && clientsData) {
        // Map client names into invoices
        const clientMap = Object.fromEntries(clientsData.map(c => [c.id, c.name]))
        setInvoices(invoicesData.map(inv => ({
          ...inv,
          client: clientMap[inv.client_id] || inv.client_id
        })))
        setClients(clientsData)
      }
      setLoading(false)
    }
    fetchData()
  }, [])

  // Calculate stats
  const openInvoices = invoices.filter(i => i.status === "open")
  const overdueInvoices = invoices.filter(i => i.status === "overdue")
  const paidInvoices = invoices.filter(i => i.status === "paid")
  const totalToReceive = openInvoices.reduce((sum, i) => sum + (i.amount || 0), 0)
  const totalPaid = paidInvoices.reduce((sum, i) => sum + (i.amount || 0), 0)
  // For chart: group by month and status
  const months = ["ינו", "פבר", "מרץ", "אפר", "מאי", "יונ", "יול", "אוג", "ספט", "אוק", "נוב", "דצמ"]
  const chartData = months.map((month, idx) => {
    const monthInvoices = invoices.filter(i => {
      const d = new Date(i.issue_date)
      return d.getMonth() === idx
    })
    return {
      month,
      paid: monthInvoices.filter(i => i.status === "paid").reduce((sum, i) => sum + (i.amount || 0), 0),
      pending: monthInvoices.filter(i => i.status === "open").reduce((sum, i) => sum + (i.amount || 0), 0),
      overdue: monthInvoices.filter(i => i.status === "overdue").reduce((sum, i) => sum + (i.amount || 0), 0),
    }
  })

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="page-heading mb-0">דשבורד</h1>
          <Button asChild>
            <Link href="/invoices/add-multistep">
              <Plus className="h-4 w-4 ml-2" />
              חשבונית חדשה
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card animate>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">סכום לקבל</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold"><Money amount={totalToReceive} /></div>
                <div className="bg-green-100 text-green-800 p-1 rounded-full">
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">+12% מהחודש הקודם</p>
            </CardContent>
          </Card>
          
          <Card animate>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">חשבוניות פתוחות</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold">{openInvoices.length}</div>
                <div className="bg-amber-100 text-amber-800 p-1 rounded-full">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">2 מהן באיחור</p>
            </CardContent>
          </Card>
          
          <Card animate>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">תשלומים שהתקבלו</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold"><Money amount={totalPaid} /></div>
                <div className="bg-blue-100 text-blue-800 p-1 rounded-full">
                  <Banknote className="h-4 w-4" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">החודש הנוכחי</p>
            </CardContent>
          </Card>
          
          <Card animate>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">לקוחות פעילים</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold">{clients.length}</div>
                <div className="bg-purple-100 text-purple-800 p-1 rounded-full">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">+1 לקוח החודש</p>
            </CardContent>
          </Card>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>מגמות תשלומים</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{ top: 10, right: 0, left: 0, bottom: 20 }}
                  >
                    <defs>
                      <linearGradient id="colorPaid" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0.2} />
                      </linearGradient>
                      <linearGradient id="colorPending" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#eab308" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#eab308" stopOpacity={0.2} />
                      </linearGradient>
                      <linearGradient id="colorOverdue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0.2} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis 
                      dataKey="month" 
                      mirror 
                      reversed
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis 
                      orientation="right"
                      mirror
                      axisLine={false}
                      tickLine={false} 
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value) => `₪${value}`}
                    />
                    <Tooltip 
                      formatter={(value, name) => [
                        `₪${value}`,
                        name === "paid" ? "שולמו" : 
                        name === "pending" ? "בהמתנה" : "באיחור"
                      ]}
                      labelFormatter={(label) => `חודש: ${label}`}
                    />
                    <Area
                      type="monotone"
                      dataKey="paid"
                      stroke="#22c55e"
                      fillOpacity={1}
                      fill="url(#colorPaid)"
                      name="שולמו"
                    />
                    <Area
                      type="monotone"
                      dataKey="pending"
                      stroke="#eab308"
                      fillOpacity={1}
                      fill="url(#colorPending)"
                      name="בהמתנה"
                    />
                    <Area
                      type="monotone"
                      dataKey="overdue"
                      stroke="#ef4444"
                      fillOpacity={1}
                      fill="url(#colorOverdue)"
                      name="באיחור"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>לקוחות אחרונים</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/clients" className="text-sm">
                  כל הלקוחות
                  <ArrowRight className="h-4 w-4 mr-1 flip-x" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {invoices.map((invoice) => (
                  <div key={invoice.id} className="flex items-center gap-4">
                    <div className="h-8 w-8 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-medium">
                      {invoice.client.substring(0, 2)}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium">{invoice.client}</div>
                      <div className="text-xs text-muted-foreground">
                        {openInvoices.filter(i => i.client_id === invoice.client_id).length} חשבוניות פתוחות
                      </div>
                    </div>
                    <div className="text-sm numeric font-medium">
                      <Money amount={invoice.amount} />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>חשבוניות פתוחות</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/invoices" className="text-sm">
                כל החשבוניות
                <ArrowRight className="h-4 w-4 mr-1 flip-x" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {invoices.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-right">
                      <th className="pb-3 font-medium">מספר</th>
                      <th className="pb-3 font-medium">לקוח</th>
                      <th className="pb-3 font-medium">סכום</th>
                      <th className="pb-3 font-medium">תאריך</th>
                      <th className="pb-3 font-medium">סטטוס</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((invoice) => (
                      <tr key={invoice.id} className="border-b">
                        <td className="py-3">
                          <Link href={`/invoices/${invoice.id}`} className="text-primary hover:underline">
                            {invoice.number}
                          </Link>
                        </td>
                        <td className="py-3">{invoice.client}</td>
                        <td className="py-3">
                          <Money amount={invoice.amount} />
                        </td>
                        <td className="py-3">{new Date(invoice.issue_date).toLocaleDateString('he-IL')}</td>
                        <td className="py-3">
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            invoice.status === 'paid' 
                              ? 'bg-green-50 text-green-700' 
                              : invoice.status === 'overdue'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                          }`}>
                            {invoice.status === 'paid' 
                              ? 'שולם' 
                              : invoice.status === 'overdue' 
                                ? 'באיחור' 
                                : 'ממתין'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="אין חשבוניות פתוחות"
                description="כל החשבוניות שלך שולמו! נראה שהעסק משגשג."
                icon={<FileText className="h-8 w-8 text-muted-foreground" />}
                action={
                  <Button asChild>
                    <Link href="/invoices/add-multistep">
                      <Plus className="h-4 w-4 ml-2" />
                      חשבונית חדשה
                    </Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  )
}