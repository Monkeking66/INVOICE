"use client"

import { useState, useEffect } from "react"
import { PageTransition } from "@/components/ui/page-transition"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Money } from "@/components/ui/money"
import { BarChart3, ArrowUpRight, ArrowDownRight, Clock, ArrowRight, Banknote, FileText, Users, Plus, BarChart, LineChart, PieChart, HelpCircle } from "lucide-react"
import Link from "next/link"
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart as RechartsBarChart,
  Bar,
  LineChart as RechartsLineChart,
  Line,
} from "recharts"
// Demo mode: use mock data instead of Supabase
import { WalletIcon, ReceiptIcon, CheckCircleIcon, UsersIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const mockInvoices = [
  { id: '1', client_id: '1', number: 'INV-001', amount: 2500, issue_date: '2024-03-10', due_date: '2024-04-10', status: 'paid', client: 'אלפאטק בע"מ' },
  { id: '2', client_id: '1', number: 'INV-002', amount: 5000, issue_date: '2024-03-15', due_date: '2024-04-15', status: 'open', client: 'אלפאטק בע"מ' },
  { id: '3', client_id: '1', number: 'INV-003', amount: 1500, issue_date: '2024-02-20', due_date: '2024-03-20', status: 'overdue', client: 'אלפאטק בע"מ' },
  { id: '4', client_id: '2', number: 'INV-004', amount: 3000, issue_date: '2024-03-01', due_date: '2024-04-01', status: 'open', client: 'גרפיקס דיזיין' },
  { id: '5', client_id: '3', number: 'INV-005', amount: 7500, issue_date: '2024-01-25', due_date: '2024-02-25', status: 'paid', client: 'נטוורקס פתרונות' },
];

const mockClients = [
  { id: '1', name: 'אלפאטק בע"מ' },
  { id: '2', name: 'גרפיקס דיזיין' },
  { id: '3', name: 'נטוורקס פתרונות' },
];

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

type ChartType = 'cashFlow' | 'clientCount' | 'invoiceCount' | 'invoiceAging';

const isValidDate = (d: any): d is Date => d instanceof Date && !isNaN(d.getTime());

// Define a component for the button content
const ChartButtonContent = ({
  chartType,
}: { chartType: ChartType })=> (
  <div className="flex items-center gap-1">
    {chartType === 'cashFlow' && <BarChart3 className="h-4 w-4" />}
    {chartType === 'clientCount' && <Users className="h-4 w-4" />}
    {chartType === 'invoiceCount' && <FileText className="h-4 w-4" />}
    {chartType === 'invoiceAging' && <Clock className="h-4 w-4" />}
    <span>סוג נתונים</span>
  </div>
);

export default function DashboardPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [chartType, setChartType] = useState<ChartType>('cashFlow')
  const router = useRouter()

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setTimeout(() => {
        setInvoices(mockInvoices);
        setClients(mockClients);
        setLoading(false);
      }, 500);
    }
    fetchData()
  }, [])

  // Calculate stats
  const openInvoices = invoices.filter(i => i.status === "open")
  const overdueInvoices = invoices.filter(i => i.status === "overdue")
  const paidInvoices = invoices.filter(i => i.status === "paid")
  const totalToReceive = openInvoices.reduce((sum, i) => sum + (i.amount || 0), 0)
  const totalOverdue = overdueInvoices.reduce((sum, i) => sum + (i.amount || 0), 0)
  const totalPaid = paidInvoices.reduce((sum, i) => sum + (i.amount || 0), 0)
  
  // Calculate VAT (17% in Israel)
  const vatRate = 0.17
  const vatToReceive = totalToReceive * vatRate
  
  // Calculate invoices due soon (within next 14 days)
  const currentDate = new Date()
  const twoWeeksFromNow = new Date()
  twoWeeksFromNow.setDate(currentDate.getDate() + 14)
  
  const invoicesDueSoon = openInvoices.filter(inv => {
    const dueDate = new Date(inv.due_date)
    return dueDate >= currentDate && dueDate <= twoWeeksFromNow
  })
  
  const totalDueSoon = invoicesDueSoon.reduce((sum, i) => sum + (i.amount || 0), 0)
  
  // Calculate expected cash flow (due in next 30 days)
  const thirtyDaysFromNow = new Date()
  thirtyDaysFromNow.setDate(currentDate.getDate() + 30)
  
  const expectedCashFlow = openInvoices.filter(inv => {
    const dueDate = new Date(inv.due_date)
    return dueDate >= currentDate && dueDate <= thirtyDaysFromNow
  }).reduce((sum, i) => sum + (i.amount || 0), 0)
  
  // Calculate invoice aging data
  const today = new Date();
  const agingData = [
    { range: '0-30 יום', count: 0, amount: 0 },
    { range: '31-60 יום', count: 0, amount: 0 },
    { range: '61-90 יום', count: 0, amount: 0 },
    { range: '90+ יום', count: 0, amount: 0 },
  ];

  overdueInvoices.forEach(inv => {
    const dueDate = new Date(inv.due_date);
    if (!isValidDate(dueDate)) return; // Skip if due date is invalid

    const timeDiff = today.getTime() - dueDate.getTime();
    const daysOverdue = Math.floor(timeDiff / (1000 * 3600 * 24));

    if (daysOverdue >= 0 && daysOverdue <= 30) {
      agingData[0].count++;
      agingData[0].amount += (inv.amount || 0);
    } else if (daysOverdue > 30 && daysOverdue <= 60) {
      agingData[1].count++;
      agingData[1].amount += (inv.amount || 0);
    } else if (daysOverdue > 60 && daysOverdue <= 90) {
      agingData[2].count++;
      agingData[2].amount += (inv.amount || 0);
    } else if (daysOverdue > 90) {
      agingData[3].count++;
      agingData[3].amount += (inv.amount || 0);
    }
  });

  // For chart: group by month and status
  const months = ["ינו", "פבר", "מרץ", "אפר", "מאי", "יונ", "יול", "אוג", "ספט", "אוק", "נוב", "דצמ"]
  
  // Cash flow chart data
  const cashFlowData = months.map((month, idx) => {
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
  
  // Client count chart data
  const clientCountData = months.map((month, idx) => {
    // Count clients with invoices in this month
    const clientsThisMonth = new Set()
    invoices.forEach(i => {
      const d = new Date(i.issue_date)
      if (d.getMonth() === idx) {
        clientsThisMonth.add(i.client_id)
      }
    })
    return {
      month,
      clients: clientsThisMonth.size,
    }
  })
  
  // Invoice count chart data
  const invoiceCountData = months.map((month, idx) => {
    const monthInvoices = invoices.filter(i => {
      const d = new Date(i.issue_date)
      return d.getMonth() === idx
    })
    return {
      month,
      paid: monthInvoices.filter(i => i.status === "paid").length,
      pending: monthInvoices.filter(i => i.status === "open").length,
      overdue: monthInvoices.filter(i => i.status === "overdue").length,
    }
  })
  
  // Get chart data based on selected type
  const getChartData = () => {
    switch (chartType) {
      case 'cashFlow':
        return cashFlowData
      case 'clientCount':
        return clientCountData
      case 'invoiceCount':
        return invoiceCountData
      case 'invoiceAging':
        return agingData
      default:
        return cashFlowData
    }
  }
  
  // Get chart title based on selected type
  const getChartTitle = () => {
    switch (chartType) {
      case 'cashFlow':
        return 'מגמות תשלומים'
      case 'clientCount':
        return 'מספר לקוחות לפי חודש'
      case 'invoiceCount':
        return 'מספר חשבוניות לפי חודש'
      case 'invoiceAging':
        return 'גיל חשבוניות פתוחות'
      default:
        return 'מגמות תשלומים'
    }
  }

  const latestClients = clients.map(client => ({
    ...client,
    openInvoices: openInvoices.filter(i => i.client_id === client.id).length,
    amountDue: openInvoices.filter(i => i.client_id === client.id).reduce((sum, i) => sum + (i.amount || 0), 0)
  }))

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="page-heading mb-0">דשבורד</h1>
          <Button asChild>
            <Link href="/invoices/create">
              <Plus className="h-4 w-4 ml-2" />
              חשבונית חדשה
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex flex-col">
                <h3 className="text-xl font-semibold text-right mb-3">סכום לקבל</h3>
                <div className="flex justify-between items-center">
                  <div className="text-2xl font-bold text-right">
                    <Money amount={totalToReceive} />
                  </div>
                  <div className="p-2 rounded-full bg-primary/10">
                    <WalletIcon className="h-6 w-6 text-primary" />
                  </div>
                </div>
                <div className="flex justify-between mt-3">
                  <p className="text-sm text-muted-foreground">כולל מע"מ:</p>
                  <p className="text-sm font-medium"><Money amount={totalToReceive + vatToReceive} /></p>
                </div>
                <div className="flex justify-between mt-1">
                  <p className="text-sm text-rose-600">באיחור:</p>
                  <p className="text-sm font-medium text-rose-600"><Money amount={totalOverdue} /></p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex flex-col">
                <h3 className="text-xl font-semibold text-right mb-3">חשבוניות לתשלום</h3>
                <div className="flex justify-between items-center">
                  <div className="text-2xl font-bold text-right">
                    {invoicesDueSoon.length}
                  </div>
                  <div className="p-2 rounded-full bg-amber-100">
                    <ReceiptIcon className="h-6 w-6 text-amber-600" />
                  </div>
                </div>
                <div className="flex justify-between mt-3">
                  <p className="text-sm text-muted-foreground">ב-14 ימים הקרובים</p>
                  <p className="text-sm font-medium"><Money amount={totalDueSoon} /></p>
                </div>
                <div className="mt-1">
                  <p className="text-sm text-amber-600">דורש טיפול בקרוב</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex flex-col">
                <h3 className="text-xl font-semibold text-right mb-3">הכנסות החודש</h3>
                <div className="flex justify-between items-center">
                  <div className="text-2xl font-bold text-right">
                    <Money amount={totalPaid} />
                  </div>
                  <div className="p-2 rounded-full bg-green-100">
                    <CheckCircleIcon className="h-6 w-6 text-green-600" />
                  </div>
                </div>
                <div className="flex justify-between mt-3">
                  <p className="text-sm text-muted-foreground">מע"מ שהתקבל:</p>
                  <p className="text-sm font-medium"><Money amount={totalPaid * vatRate} /></p>
                </div>
                <div className="mt-1">
                  <p className="text-sm text-green-600">החודש הנוכחי</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex flex-col">
                <h3 className="text-xl font-semibold text-right mb-3">תזרים צפוי</h3>
                <div className="flex justify-between items-center">
                  <div className="text-2xl font-bold text-right">
                    <Money amount={expectedCashFlow} />
                  </div>
                  <div className="p-2 rounded-full bg-blue-100">
                    <BarChart3 className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
                <div className="flex justify-between mt-3">
                  <p className="text-sm text-muted-foreground">צפי ל-30 ימים</p>
                  <p className="text-sm font-medium"><Money amount={expectedCashFlow + (expectedCashFlow * vatRate)} /> כולל מע"מ</p>
                </div>
                <div className="mt-1">
                  <p className="text-sm text-blue-600">על בסיס תאריכי תשלום</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{getChartTitle()}</CardTitle>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="flex items-center gap-1">
                    {/* Content directly inside Button */}
                    {chartType === 'cashFlow' && <BarChart3 className="h-4 w-4" />}
                    {chartType === 'clientCount' && <Users className="h-4 w-4" />}
                    {chartType === 'invoiceCount' && <FileText className="h-4 w-4" />}
                    {chartType === 'invoiceAging' && <Clock className="h-4 w-4" />}
                    <span>סוג נתונים</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setChartType('cashFlow')}>
                    <BarChart3 className="h-4 w-4 ml-2" />
                    <span>תזרים מזומנים</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setChartType('clientCount')}>
                    <Users className="h-4 w-4 ml-2" />
                    <span>מספר לקוחות</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setChartType('invoiceCount')}>
                    <FileText className="h-4 w-4 ml-2" />
                    <span>מספר חשבוניות</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setChartType('invoiceAging')}>
                    <Clock className="h-4 w-4 ml-2" />
                    <span>גיל חשבוניות</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  {((): React.ReactElement => {
                    if (chartType === 'cashFlow') {
                      return (
                    <AreaChart
                      data={cashFlowData}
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
                      );
                    }
                    if (chartType === 'clientCount') {
                      return (
                    <RechartsBarChart
                      data={clientCountData}
                      margin={{ top: 10, right: 0, left: 0, bottom: 20 }}
                    >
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
                      />
                      <Tooltip 
                        formatter={(value) => [`${value}`, 'לקוחות']}
                        labelFormatter={(label) => `חודש: ${label}`}
                      />
                      <Bar 
                        dataKey="clients" 
                        fill="#3b82f6" 
                        radius={[4, 4, 0, 0]}
                        name="לקוחות"
                      />
                    </RechartsBarChart>
                      );
                    }
                    if (chartType === 'invoiceCount') {
                      return (
                    <RechartsBarChart
                      data={invoiceCountData}
                      margin={{ top: 10, right: 0, left: 0, bottom: 20 }}
                    >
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
                      />
                      <Tooltip 
                        formatter={(value, name) => [
                          `${value}`,
                          name === "paid" ? "שולמו" : 
                          name === "pending" ? "בהמתנה" : "באיחור"
                        ]}
                        labelFormatter={(label) => `חודש: ${label}`}
                      />
                      <Bar 
                        dataKey="paid" 
                        fill="#22c55e" 
                        radius={[4, 4, 0, 0]}
                        name="שולמו"
                      />
                      <Bar 
                        dataKey="pending" 
                        fill="#eab308" 
                        radius={[4, 4, 0, 0]}
                        name="בהמתנה"
                      />
                      <Bar 
                        dataKey="overdue" 
                        fill="#ef4444" 
                        radius={[4, 4, 0, 0]}
                        name="באיחור"
                      />
                    </RechartsBarChart>
                      );
                    }
                    if (chartType === 'invoiceAging') {
                      return (
                    <RechartsBarChart
                      data={agingData}
                      margin={{ top: 10, right: 0, left: 0, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis 
                        dataKey="range" 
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
                          name === 'amount' ? `₪${value}` : value,
                          name === 'amount' ? 'סכום' : 'מספר חשבוניות'
                        ]}
                        labelFormatter={(label) => `טווח גיל: ${label}`}
                        contentStyle={{ direction: "rtl", textAlign: "right" }}
                        itemStyle={{ textAlign: "right" }}
                      />
                      <Bar 
                        dataKey="amount" 
                        fill="#ef4444" // Using red for overdue aging
                        radius={[4, 4, 0, 0]}
                        name="סכום"
                      />
                       <Bar 
                        dataKey="count" 
                        fill="#eab308" // Using amber for count
                        radius={[4, 4, 0, 0]}
                        name="מספר חשבוניות"
                      />
                    </RechartsBarChart>
                      );
                    }
                    return <></>;
                  })()}
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>לקוחות אחרונים</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/clients" className="text-sm">
                  לכל הלקוחות
                  <ArrowRight className="h-4 w-4 mr-1 flip-x" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {latestClients.slice(0, 3).map((client) => (
                  <div 
                    key={client.id}
                    className="flex items-center justify-between p-4 border-b last:border-b-0 hover:bg-muted/20 transition-colors cursor-pointer"
                    onClick={() => router.push(`/clients/${client.id}`)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">
                        {client.name.substring(0, 2)}
                      </div>
                      <div>
                        <h3 className="font-medium">{client.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {client.openInvoices} חשבוניות פתוחות
                        </p>
                      </div>
                    </div>
                    <div className="font-medium"><Money amount={client.amountDue} /></div>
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
                    {invoices.slice(0, 3).map((invoice) => (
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