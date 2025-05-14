"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowRight, Building2, Palette, Bell, Upload, Check, RefreshCw, ArrowLeft } from "lucide-react"
import { supabase } from "@/lib/supabaseClient"

export default function OnboardingPage() {
  const router = useRouter()
  // RTL order: business (right), reminders (middle), branding (left)
  const steps = ["business", "reminders", "branding"];
  const [currentStep, setCurrentStep] = useState(steps[0]);
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [isEmailVerified, setIsEmailVerified] = useState(false)
  
  // Business Info
  const [businessName, setBusinessName] = useState("")
  const [businessAddress, setBusinessAddress] = useState("")
  const [businessPhone, setBusinessPhone] = useState("")
  
  // Branding
  const [primaryColor, setPrimaryColor] = useState("#0066FF")
  const [logo, setLogo] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState("")
  
  // Reminders
  const [reminderDays, setReminderDays] = useState("7")
  const [reminderMessage, setReminderMessage] = useState("")

  // Check if user is authenticated and email is verified
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        router.push("/auth/login")
        return
      }
      
      if (!session.user.email_confirmed_at) {
        router.push("/auth/verify-email")
        return
      }
      
      setIsEmailVerified(true)
    }
    
    checkAuth()
  }, [router])

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setLogo(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setLogoPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }
  
  const handleSubmit = async () => {
    setIsLoading(true)
    setError("")
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("לא נמצא משתמש מחובר")
      
      // Upload logo if exists
      let logoUrl = ""
      if (logo) {
        const { data, error: uploadError } = await supabase.storage
          .from("users")
          .upload(`${user.id}/logo`, logo)
          
        if (uploadError) throw uploadError
        
        const { data: { publicUrl } } = supabase.storage
          .from("users")
          .getPublicUrl(`${user.id}/logo`)
          
        logoUrl = publicUrl
      }
      
      // Update user profile
      const { error: updateError } = await supabase
      .from("users")
        .update({
        business_name: businessName,
          business_address: businessAddress,
        business_phone: businessPhone,
          primary_color: primaryColor,
          logo_url: logoUrl || null,
          reminder_days: parseInt(reminderDays),
          reminder_message: reminderMessage || null,
          onboarding_completed: true,
        })
        .eq("id", user.id)
      
      if (updateError) throw updateError
      
      router.push("/dashboard")
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const isStepComplete = (step: string) => {
    switch (step) {
      case "business":
        return businessName.length > 0 && businessAddress.length > 0 && businessPhone.length > 0
      case "branding":
        return primaryColor.length > 0
      case "reminders":
        return reminderDays.length > 0
      default:
        return false
    }
  }
  
  const stepIcon = (step: string) => {
    switch (step) {
      case "business":
        return <Building2 className="h-5 w-5" />
      case "branding":
        return <Palette className="h-5 w-5" />
      case "reminders":
        return <Bell className="h-5 w-5" />
      default:
        return null
    }
  }
  
  if (!isEmailVerified) {
    return null // Don't render anything while checking auth
  }
  
  return (
    <div className="max-w-2xl mx-auto" dir="rtl">
            <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-10"
      >
        <h1 className="text-4xl font-bold mb-4">ברוכים הבאים!</h1>
        <p className="text-lg text-muted-foreground">
          בואו נתחיל להגדיר את החשבון שלכם
        </p>
      </motion.div>
      <Card className="shadow-xl">
        <Tabs value={currentStep} onValueChange={setCurrentStep} className="w-full">
          <div className="px-6 pt-6">
            <TabsList className="w-full grid grid-cols-3 gap-4" dir="rtl">
              {steps.map((step) => (
                <TabsTrigger
                  key={step}
                  value={step}
                  className="flex items-center gap-2 data-[state=active]:shadow-lg"
                  disabled={(() => {
                    const idx = steps.indexOf(step);
                    if (idx === 0) return false; // rightmost (first) is always enabled
                    // Only enable if previous step is complete
                    return !isStepComplete(steps[idx - 1]);
                  })()}
                >
                  {stepIcon(step)}
                  <span className="hidden sm:inline">
                    {step === "business" ? "פרטי העסק" : step === "branding" ? "מיתוג" : "תזכורות"}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <div className="p-6">
            <AnimatePresence mode="wait">
              {/* Business Info (rightmost, first step) */}
              <TabsContent value="business" className="mt-0">
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4 text-right"
                >
              <div className="space-y-2">
                    <Label htmlFor="businessName" className="block text-right">שם העסק</Label>
                <Input 
                      id="businessName"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                      className="text-right"
                      dir="rtl"
                      placeholder="העסק שלי בע״מ"
                />
              </div>
              <div className="space-y-2">
                    <Label htmlFor="businessAddress" className="block text-right">כתובת העסק</Label>
                <Input 
                      id="businessAddress"
                      value={businessAddress}
                      onChange={(e) => setBusinessAddress(e.target.value)}
                      className="text-right"
                      dir="rtl"
                      placeholder="רחוב ומספר, עיר"
                />
              </div>
              <div className="space-y-2">
                    <Label htmlFor="businessPhone" className="block text-right">טלפון</Label>
                <Input 
                      id="businessPhone"
                  value={businessPhone}
                  onChange={(e) => setBusinessPhone(e.target.value)}
                      className="text-right"
                      placeholder="050-0000000"
                      dir="ltr"
                />
              </div>
                  {error && (
                    <motion.p 
                      className="text-sm text-destructive text-right"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {error}
                    </motion.p>
                  )}
                  <div className="flex flex-row-reverse gap-2 justify-between">
                    {/* No back button on first step */}
                    <div />
                    <Button
                      className="w-40 flex flex-row-reverse items-center justify-center"
                      onClick={() => setCurrentStep("reminders")}
                      disabled={!isStepComplete("business")}
                    >
                      המשך לתזכורות
                      <ArrowLeft className="mr-2 h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              </TabsContent>
              {/* Reminders (middle) */}
              <TabsContent value="reminders" className="mt-0">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6 text-right"
                >
              <div className="space-y-2">
                    <Label htmlFor="reminderDays" className="block text-right">ימים לפני תאריך התשלום</Label>
                    <Input
                      id="reminderDays"
                      type="number"
                      min="1"
                      max="30"
                      value={reminderDays}
                      onChange={(e) => setReminderDays(e.target.value)}
                      className="text-right"
                      dir="rtl"
                    />
                    <p className="text-sm text-muted-foreground text-right">
                      כמה ימים לפני מועד התשלום לשלוח תזכורת?
                    </p>
            </div>
              <div className="space-y-2">
                    <Label htmlFor="reminderMessage" className="block text-right">הודעת תזכורת מותאמת אישית (אופציונלי)</Label>
                    <Input
                      id="reminderMessage"
                      value={reminderMessage}
                      onChange={(e) => setReminderMessage(e.target.value)}
                      className="text-right"
                      dir="rtl"
                      placeholder="תודה על שיתוף הפעולה!"
                    />
                    <p className="text-sm text-muted-foreground text-right">
                      הודעה שתתווסף לתזכורת האוטומטית?
                </p>
              </div>
                  {error && (
                    <motion.p 
                      className="text-sm text-destructive text-right"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {error}
                    </motion.p>
                  )}
                  <div className="flex flex-row-reverse gap-2 justify-between">
                    <Button
                      className="w-40 flex flex-row-reverse items-center justify-center"
                      onClick={() => setCurrentStep("business")}
                    >
                      <ArrowRight className="ml-2 h-4 w-4" />
                      חזרה לפרטי העסק
                    </Button>
                    <Button
                      className="w-40 flex flex-row-reverse items-center justify-center"
                      onClick={() => setCurrentStep("branding")}
                      disabled={!isStepComplete("reminders")}
                    >
                      המשך למיתוג
                      <ArrowLeft className="mr-2 h-4 w-4" />
                    </Button>
              </div>
                </motion.div>
              </TabsContent>
              {/* Branding (leftmost, last step) */}
              <TabsContent value="branding" className="mt-0">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6 text-right"
                >
                  <div className="space-y-4">
                    <Label className="block text-right">צבע ראשי</Label>
                    <div className="flex gap-4 items-center justify-end">
                      <Input
                        type="color"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="h-10 w-20 p-1 cursor-pointer"
                      />
                      <Input
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="text-right font-mono"
                        dir="ltr"
                        maxLength={7}
                      />
              </div>
            </div>
                  <div className="space-y-4">
                    <Label className="block text-right">לוגו</Label>
                    <div className="border-2 border-dashed rounded-lg p-6 text-center">
                      {logoPreview ? (
                        <div className="relative group">
                          <img 
                            src={logoPreview} 
                            alt="Logo preview" 
                            className="max-h-32 mx-auto"
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Button
                              variant="ghost"
                              className="text-white"
                              onClick={() => {
                                setLogo(null)
                                setLogoPreview("")
                              }}
                            >
                              הסר
                </Button>
              </div>
                        </div>
                      ) : (
                        <label className="cursor-pointer block">
                          <Input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleLogoChange}
                          />
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <Upload className="h-8 w-8" />
                            <span>העלה לוגו</span>
                            <span className="text-sm">או גרור לכאן</span>
                </div>
                        </label>
                      )}
              </div>
            </div>
                  {error && (
                    <motion.p 
                      className="text-sm text-destructive text-right"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {error}
                    </motion.p>
                  )}
                  <div className="flex flex-row-reverse gap-2 justify-between">
          <Button
                      className="w-40 flex flex-row-reverse items-center justify-center"
                      onClick={() => setCurrentStep("reminders")}
          >
                      <ArrowRight className="ml-2 h-4 w-4" />
                      חזרה לתזכורות
          </Button>
          <Button
                      className="w-40 flex flex-row-reverse items-center justify-center"
                      onClick={handleSubmit}
                      disabled={!isStepComplete("branding") || isLoading}
                    >
                      {isLoading ? (
                        "מגדיר את החשבון..."
            ) : (
              <>
                          סיום והתחלת שימוש
                          <Check className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </div>
                </motion.div>
              </TabsContent>
            </AnimatePresence>
          </div>
        </Tabs>
      </Card>
    </div>
  )
}