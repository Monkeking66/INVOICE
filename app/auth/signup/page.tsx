"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { supabase } from "@/lib/supabaseClient"
import { ArrowLeft } from "lucide-react"

export default function SignupPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isEmailValid, setIsEmailValid] = useState(false)
  const [isPasswordValid, setIsPasswordValid] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setEmail(value)
    setIsEmailValid(value.includes('@') && value.includes('.'))
  }
  
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setPassword(value)
    setIsPasswordValid(
      value.length >= 8 && 
      /[A-Z]/.test(value) && 
      /[0-9]/.test(value) && 
      /[^A-Za-z0-9]/.test(value)
    )
  }
  
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    // Check email existence via API
    try {
      const res = await fetch("/api/check-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      const { exists, confirmed, error: apiError } = await res.json()
      if (apiError) {
        setError("שגיאה בבדיקת האימייל. נסה שוב.")
        setIsLoading(false)
        return
      }
      if (exists) {
        setError("כתובת האימייל כבר בשימוש. אנא התחבר או אפס סיסמה.")
        setIsLoading(false)
        return
      }
      // Only proceed if not exists
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      })
      if (error) {
        setError(error.message)
        setIsLoading(false)
        return
      }
      router.push("/auth/verify-email")
    } catch (err) {
      setError("אירעה שגיאה בהרשמה")
    } finally {
      setIsLoading(false)
    }
  }
  
  return (
    <Card className="w-full shadow-xl">
      <form onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle className="text-2xl">הרשמה</CardTitle>
          <CardDescription>צרו חשבון חדש והתחילו לנהל את החשבוניות שלכם</CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-right block">אימייל</Label>
            <Input
              id="email"
              type="email"
              placeholder="your@email.com"
              required
              value={email}
              onChange={handleEmailChange}
              className="text-right dir-ltr"
              disabled={isLoading}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password" className="block">סיסמה</Label>
            <Input
              id="password"
              type="password"
              required
              value={password}
              onChange={handlePasswordChange}
              className="text-right"
              disabled={isLoading}
            />
            <p className={`text-sm ${isPasswordValid ? 'text-success' : 'text-muted-foreground'}`}>
              לפחות 8 תווים עם אות גדולה, מספר וסימן מיוחד
            </p>
          </div>
          
          <div className="space-y-3">
          <div className="flex items-center space-x-2 space-x-reverse">
              <Checkbox 
                id="terms" 
                checked={acceptedTerms}
                onCheckedChange={(checked) => setAcceptedTerms(checked as boolean)}
                disabled={isLoading}
              />
              <label
                htmlFor="terms"
                className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                קראתי ואני מסכים/ה ל
                <Link href="#" className="text-primary hover:text-primary/80 transition-colors mx-1">
                  תנאי השימוש
                </Link>
                ול
                <Link href="#" className="text-primary hover:text-primary/80 transition-colors mr-1">
                  מדיניות הפרטיות
                </Link>
              </label>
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
        </CardContent>
        <div className="items-center px-6 pt-0 flex flex-col">
          <Button 
            type="submit" 
            className="w-full py-6"
            size="lg"
            disabled={!isEmailValid || !isPasswordValid || !acceptedTerms || isLoading}
          >
            <motion.span
              animate={isEmailValid && isPasswordValid && acceptedTerms && !isLoading ? { y: [0, -2, 0] } : {}}
              transition={{ repeat: 0, duration: 0.3 }}
              className="flex items-center gap-2"
            >
              {isLoading ? "יוצר חשבון..." : "יצירת חשבון"}
              {isEmailValid && isPasswordValid && acceptedTerms && !isLoading && (
                <ArrowLeft className="h-5 w-5" />
              )}
            </motion.span>
          </Button>
        </div>
        <div className="flex items-center my-4">
          <div className="flex-grow border-t border-muted-foreground/20"></div>
          <span className="mx-2 text-muted-foreground text-sm">או</span>
          <div className="flex-grow border-t border-muted-foreground/20"></div>
        </div>
        <div className="items-center px-6 pt-0 flex flex-col">
          <Button
            type="button"
            className="w-full py-6 flex items-center justify-center gap-2"
            size="lg"
            variant="outline"
            disabled={isLoading}
            onClick={async () => {
              setIsLoading(true);
              setError("");
              const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + '/onboarding' } });
              if (error) setError(error.message);
              setIsLoading(false);
            }}
          >
            <span className="flex items-center gap-2">
              {isLoading ? "מתחבר עם Google..." : "הירשם עם Google"}
              <svg width="22" height="22" viewBox="0 0 48 48" className="inline-block ml-2" style={{ direction: 'ltr' }}><g><path fill="#4285F4" d="M24 9.5c3.54 0 6.7 1.22 9.2 3.23l6.9-6.9C36.6 2.7 30.7 0 24 0 14.8 0 6.7 5.8 2.7 14.1l8.1 6.3C12.7 13.7 17.9 9.5 24 9.5z"/><path fill="#34A853" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.7-2.1 5-4.4 6.6l7 5.4c4.1-3.8 6.5-9.4 6.5-16.4z"/><path fill="#FBBC05" d="M10.8 28.2c-1-2.7-1-5.7 0-8.4l-8.1-6.3C.6 17.2 0 20.5 0 24s.6 6.8 1.7 10l8.1-6.3z"/><path fill="#EA4335" d="M24 48c6.7 0 12.3-2.2 16.4-6l-7-5.4c-2 1.4-4.6 2.2-7.4 2.2-6.1 0-11.3-4.1-13.2-9.6l-8.1 6.3C6.7 42.2 14.8 48 24 48z"/><path fill="none" d="M0 0h48v48H0z"/></g></svg>
            </span>
          </Button>
        </div>
        <div className="text-sm text-center text-muted-foreground mb-2 mt-4">
          כבר יש לך חשבון?{' '}
          <Link 
            href="/auth/login" 
            className="text-primary hover:text-primary/80 transition-colors font-medium"
          >
            כניסה
          </Link>
        </div>
      </form>
    </Card>
  )
}