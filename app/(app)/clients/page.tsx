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

export default function ClientsPage() {
  const [selectedClients, setSelectedClients] = useState<string[]>([])
  const [clients, setClients] = useState<any[]>([])
  
  useEffect(() => {
    const fetchClients = async () => {
      const { data, error } = await supabase
        .from("clients")
        .select("id, name, email, phone")
        .order("created_at", { ascending: false })
      if (data) setClients(data)
    }
    fetchClients()
  }, [])
  
  const toggleClient = (clientId: string) => {
    setSelectedClients(prev => 
      prev.includes(clientId)
        ? prev.filter(id => id !== clientId)
        : [...prev, clientId]
    )
  }
  
  const toggleAllClients = () => {
    setSelectedClients(prev => 
      prev.length === clients.length ? [] : clients.map(client => client.id)
    )
  }
  
  return (
    <PageTransition>
      <div className="space-y-6" dir="rtl">
        <div className="flex justify-between items-center">
          <h1 className="page-heading mb-0">לקוחות</h1>
          <Button asChild>
            <Link href="/clients/create" className="flex flex-row-reverse items-center">
              <Plus className="h-4 w-4 mr-2 ml-0" />
              לקוח חדש
            </Link>
          </Button>
        </div>
        
        <Card>
          <div className="p-4 border-b">
            <div className="flex gap-4 mb-4">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input 
                  placeholder="חיפוש לקוחות..." 
                  className="pr-10 text-right"
                  dir="rtl"
                />
              </div>
              <Button variant="outline" className="flex flex-row-reverse items-center">
                <Filter className="h-4 w-4 mr-2 ml-0" />
                סינון
              </Button>
            </div>
            
            {selectedClients.length > 0 && (
              <div className="flex items-center gap-4">
                <span className="text-sm text-muted-foreground">
                  {selectedClients.length} לקוחות נבחרו
                </span>
                <Button variant="outline" size="sm">
                  שלח תזכורת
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
                      checked={selectedClients.length === clients.length}
                      onCheckedChange={toggleAllClients}
                    />
                  </th>
                  <th className="p-4 font-medium text-right">שם</th>
                  <th className="p-4 font-medium text-right">אימייל</th>
                  <th className="p-4 font-medium text-right">טלפון</th>
                  <th className="p-4 font-medium text-right">סה״כ חיובים</th>
                  <th className="p-4 font-medium text-right">חשבוניות פתוחות</th>
                  <th className="p-4 font-medium text-right">סטטוס</th>
                  <th className="p-4 font-medium text-right"></th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <tr 
                    key={client.id} 
                    className="border-b hover:bg-muted/50 transition-colors text-right"
                  >
                    <td className="p-4 text-right">
                      <Checkbox
                        checked={selectedClients.includes(client.id)}
                        onCheckedChange={() => toggleClient(client.id)}
                      />
                    </td>
                    <td className="p-4 text-right">
                      <Link 
                        href={`/clients/${client.id}`}
                        className="font-medium hover:underline"
                      >
                        {client.name}
                      </Link>
                    </td>
                    <td className="p-4 text-muted-foreground text-right">{client.email || ""}</td>
                    <td className="p-4 text-muted-foreground text-right">{client.phone || ""}</td>
                    <td className="p-4 text-right">—</td>
                    <td className="p-4 text-right">—</td>
                    <td className="p-4 text-right">
                      <span className="px-2 py-1 rounded-full text-xs bg-green-50 text-green-700">
                        פעיל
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
  )
}