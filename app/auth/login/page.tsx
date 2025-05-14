"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { supabase } from "@/lib/supabaseClient"
import { ArrowLeft } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isEmailValid, setIsEmailValid] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setEmail(value)
    setIsEmailValid(value.includes('@') && value.includes('.'))
  }
  
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)
    
    try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) {
      setError(error.message)
      return
    }
    router.push("/dashboard")
    } catch (err) {
      setError("אירעה שגיאה בהתחברות")
    } finally {
      setIsLoading(false)
    }
  }
  
  return (
    <Card className="w-full shadow-xl">
      <form onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle className="text-2xl">כניסה למערכת</CardTitle>
          <CardDescription>הזינו את פרטי הכניסה שלכם כדי להתחבר</CardDescription>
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
            <div className="flex justify-between items-center">
              <Label htmlFor="password" className="block">סיסמה</Label>
              <Link 
                href="/auth/reset-password" 
                className="text-sm text-primary hover:text-primary/80 transition-colors"
              >
                שכחתי סיסמה
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="text-right"
              disabled={isLoading}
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
        </CardContent>
        <CardFooter className="flex flex-col">
          <Button 
            type="submit" 
            className="w-full mb-4 py-6"
            size="lg"
            disabled={!isEmailValid || isLoading}
          >
            <motion.span
              animate={isEmailValid && !isLoading ? { y: [0, -2, 0] } : {}}
              transition={{ repeat: 0, duration: 0.3 }}
              className="flex items-center gap-2"
            >
              {isLoading ? "מתחבר..." : "כניסה"}
              {isEmailValid && !isLoading && <ArrowLeft className="h-5 w-5" />}
            </motion.span>
          </Button>
          <Button
            type="button"
            className="w-full mb-4 py-6 flex items-center justify-center gap-2"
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
              {isLoading ? "מתחבר עם Google..." : "התחבר עם Google"}
              <svg width="22" height="22" viewBox="0 0 48 48" className="inline-block ml-2" style={{ direction: 'ltr' }}><g><path fill="#4285F4" d="M24 9.5c3.54 0 6.7 1.22 9.2 3.23l6.9-6.9C36.6 2.7 30.7 0 24 0 14.8 0 6.7 5.8 2.7 14.1l8.1 6.3C12.7 13.7 17.9 9.5 24 9.5z"/><path fill="#34A853" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.7-2.1 5-4.4 6.6l7 5.4c4.1-3.8 6.5-9.4 6.5-16.4z"/><path fill="#FBBC05" d="M10.8 28.2c-1-2.7-1-5.7 0-8.4l-8.1-6.3C.6 17.2 0 20.5 0 24s.6 6.8 1.7 10l8.1-6.3z"/><path fill="#EA4335" d="M24 48c6.7 0 12.3-2.2 16.4-6l-7-5.4c-2 1.4-4.6 2.2-7.4 2.2-6.1 0-11.3-4.1-13.2-9.6l-8.1 6.3C6.7 42.2 14.8 48 24 48z"/><path fill="none" d="M0 0h48v48H0z"/></g></svg>
            </span>
          </Button>
          
          <p className="text-sm text-center text-muted-foreground">
            אין לך חשבון?{" "}
            <Link 
              href="/auth/signup" 
              className="text-primary hover:text-primary/80 transition-colors font-medium"
            >
              הרשמה
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}