"use client"

import { useState } from "react"
import { PageTransition } from "@/components/ui/page-transition"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Building2, Mail, CreditCard, Bell, Shield, Laptop } from "lucide-react"

export default function SettingsPage() {
  const [emailTemplate, setEmailTemplate] = useState(`שלום {client_name},

מזכירים שחשבונית מספר {invoice_number} על סך {amount} ₪ מתאריך {issue_date} טרם שולמה.
תאריך אחרון לתשלום: {due_date}

לתשלום: {payment_link}

בברכה,
{business_name}`)
  
  return (
    <PageTransition>
      <div className="space-y-6" dir="rtl">
        <h1 className="page-heading">הגדרות</h1>
        
        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="flex-wrap">
            <TabsTrigger value="profile" className="gap-2 flex-row-reverse">
              <Building2 className="h-4 w-4 ml-0 mr-2" />
              פרופיל עסקי
            </TabsTrigger>
            <TabsTrigger value="emails" className="gap-2 flex-row-reverse">
              <Mail className="h-4 w-4 ml-0 mr-2" />
              תבניות מייל
            </TabsTrigger>
            <TabsTrigger value="billing" className="gap-2 flex-row-reverse">
              <CreditCard className="h-4 w-4 ml-0 mr-2" />
              חיוב ותוכנית
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-2 flex-row-reverse">
              <Bell className="h-4 w-4 ml-0 mr-2" />
              התראות
            </TabsTrigger>
            <TabsTrigger value="security" className="gap-2 flex-row-reverse">
              <Shield className="h-4 w-4 ml-0 mr-2" />
              אבטחה
            </TabsTrigger>
            <TabsTrigger value="sessions" className="gap-2 flex-row-reverse">
              <Laptop className="h-4 w-4 ml-0 mr-2" />
              מכשירים מחוברים
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="profile">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-right">פרטי העסק</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="business-name" className="block text-right">שם העסק</Label>
                    <Input id="business-name" defaultValue="Invoice Nudger" className="text-right" dir="rtl" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="business-email" className="block text-right">אימייל</Label>
                    <Input 
                      id="business-email" 
                      type="email" 
                      defaultValue="contact@example.com"
                      className="text-right"
                      dir="rtl"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="business-phone" className="block text-right">טלפון</Label>
                    <Input 
                      id="business-phone" 
                      defaultValue="03-1234567"
                      className="text-right"
                      dir="rtl"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="business-address" className="block text-right">כתובת</Label>
                    <Textarea 
                      id="business-address" 
                      defaultValue="רחוב הרצל 1, תל אביב"
                      className="text-right"
                      dir="rtl"
                    />
                  </div>
                  
                  <Button>שמור שינויים</Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="emails">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-right">תבנית תזכורת</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reminder-template" className="block text-right">תוכן המייל</Label>
                    <Textarea 
                      id="reminder-template" 
                      value={emailTemplate}
                      onChange={(e) => setEmailTemplate(e.target.value)}
                      rows={10}
                      className="text-right"
                      dir="rtl"
                    />
                    <p className="text-sm text-muted-foreground text-right">
                      משתנים זמינים: {"{client_name}"}, {"{invoice_number}"}, {"{amount}"}, {"{issue_date}"}, {"{due_date}"}, {"{payment_link}"}, {"{business_name}"}
                    </p>
                  </div>
                  
                  <Button>שמור תבנית</Button>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-right">הגדרות שליחה</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="auto-reminders" className="text-right">תזכורות אוטומטיות</Label>
                    <Switch id="auto-reminders" defaultChecked />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Label htmlFor="cc-me" className="text-right">העתק אותי במייל</Label>
                    <Switch id="cc-me" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="billing">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-right">תוכנית נוכחית</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between mb-6">
                    <div className="text-right">
                      <h3 className="font-semibold">Pro</h3>
                      <p className="text-sm text-muted-foreground">
                        ₪39 / חודש
                      </p>
                    </div>
                    <Button variant="outline">שדרג תוכנית</Button>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">חשבוניות בחודש</span>
                      <span>50 / ∞</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">לקוחות</span>
                      <span>25 / ∞</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">תבניות מותאמות</span>
                      <span>כן</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-right">פרטי חיוב</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-medium">Visa ••••4242</div>
                      <Button variant="ghost" size="sm">
                        ערוך
                      </Button>
                    </div>
                    <div className="text-sm text-muted-foreground text-right">
                      מתחדש ב-1 לאפריל, 2024
                    </div>
                  </div>
                  
                  <Button variant="outline" className="w-full">
                    הוסף אמצעי תשלום
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle className="text-right">העדפות התראות</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-right">
                    <Label className="block mb-1">תשלום התקבל</Label>
                    <p className="text-sm text-muted-foreground">
                      קבל התראה כשלקוח משלם חשבונית
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="text-right">
                    <Label className="block mb-1">חשבונית באיחור</Label>
                    <p className="text-sm text-muted-foreground">
                      קבל התראה כשחשבונית עוברת את מועד התשלום
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="text-right">
                    <Label className="block mb-1">תזכורת נשלחה</Label>
                    <p className="text-sm text-muted-foreground">
                      קבל התראה כשנשלחת תזכורת ללקוח
                    </p>
                  </div>
                  <Switch />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="security">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-right">אימות דו-שלבי</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-right">
                      <Label className="block mb-1">אימות באמצעות SMS</Label>
                      <p className="text-sm text-muted-foreground">
                        קבל קוד אימות לטלפון הנייד שלך
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="sessions">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-right">מכשירים מחוברים</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 border rounded-lg">
                      <div className="text-right">
                        <div className="font-medium">Chrome - Windows</div>
                        <div className="text-sm text-muted-foreground">המכשיר הנוכחי</div>
                      </div>
                      <Button variant="ghost" size="sm" disabled>
                        נוכחי
                      </Button>
                    </div>
                    <div className="flex justify-between items-center p-3 border rounded-lg">
                      <div className="text-right">
                        <div className="font-medium">Safari - iPhone</div>
                        <div className="text-sm text-muted-foreground">הפעלה אחרונה: היום, 12:42</div>
                      </div>
                      <Button variant="outline" size="sm" className="text-destructive">
                        נתק
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageTransition>
  )
}