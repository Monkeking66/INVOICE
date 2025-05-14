"use client"

import { useState } from "react"
import { PageTransition } from "@/components/ui/page-transition"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Filter, CheckCircle2, XCircle, RefreshCw } from "lucide-react"

const emailLogs = [
  {
    id: "1",
    recipient: "contact@alpha.co.il",
    subject: "תזכורת: חשבונית INV-001",
    sentAt: "2024-03-15T10:30:00",
    status: "delivered",
    openedAt: "2024-03-15T11:45:00"
  },
  {
    id: "2",
    recipient: "hello@graphix.co.il",
    subject: "תזכורת: חשבונית INV-002",
    sentAt: "2024-03-14T15:20:00",
    status: "failed",
    error: "Invalid email address"
  },
  {
    id: "3",
    recipient: "info@networks.co.il",
    subject: "תזכורת: חשבונית INV-003",
    sentAt: "2024-03-13T09:15:00",
    status: "delivered",
    openedAt: "2024-03-13T14:30:00"
  }
]

export default function EmailLogsPage() {
  const [selectedStatus, setSelectedStatus] = useState<string>("all")
  
  // Format date in the appropriate Hebrew format
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("he-IL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  };
  
  return (
    <PageTransition>
      <div className="space-y-6" dir="rtl">
        <h1 className="page-heading">היסטוריית מיילים</h1>
        
        <Card>
          <div className="p-4 border-b">
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input 
                  placeholder="חיפוש לפי נמען או נושא..." 
                  className="pr-10 text-right"
                  dir="rtl"
                />
              </div>
              <Select value={selectedStatus} onValueChange={setSelectedStatus} dir="rtl">
                <SelectTrigger className="w-[180px] text-right">
                  <SelectValue placeholder="סטטוס" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-right">הכל</SelectItem>
                  <SelectItem value="delivered" className="text-right">נשלח</SelectItem>
                  <SelectItem value="failed" className="text-right">נכשל</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" className="flex flex-row-reverse items-center">
                <Filter className="h-4 w-4 mr-2 ml-0" />
                סינון
              </Button>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full" dir="rtl">
              <thead>
                <tr className="border-b text-right">
                  <th className="p-4 font-medium text-right">סטטוס</th>
                  <th className="p-4 font-medium text-right">נמען</th>
                  <th className="p-4 font-medium text-right">נושא</th>
                  <th className="p-4 font-medium text-right">נשלח ב</th>
                  <th className="p-4 font-medium text-right">נפתח ב</th>
                  <th className="p-4 font-medium text-right">פעולות</th>
                </tr>
              </thead>
              <tbody>
                {emailLogs.map((log) => (
                  <tr 
                    key={log.id} 
                    className={`border-b hover:bg-muted/50 transition-colors text-right ${
                      log.status === "failed" ? "bg-rose-50" : ""
                    }`}
                  >
                    <td className="p-4 text-right">
                      {log.status === "delivered" ? (
                        <div className="flex flex-row-reverse items-center text-green-600">
                          <CheckCircle2 className="h-4 w-4 mr-2 ml-0" />
                          נשלח
                        </div>
                      ) : (
                        <div className="flex flex-row-reverse items-center text-rose-600">
                          <XCircle className="h-4 w-4 mr-2 ml-0" />
                          נכשל
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-right">{log.recipient}</td>
                    <td className="p-4 text-right">{log.subject}</td>
                    <td className="p-4 text-right">
                      {formatDate(log.sentAt)}
                    </td>
                    <td className="p-4 text-right">
                      {log.openedAt ? (
                        formatDate(log.openedAt)
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      {log.status === "failed" && (
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 flex flex-row-reverse items-center"
                        >
                          <RefreshCw className="h-4 w-4 mr-2 ml-0" />
                          שלח שוב
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </PageTransition>
  )
}