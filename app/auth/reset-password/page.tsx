"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ArrowLeft, ArrowRight, Mail } from "lucide-react"
import { supabase } from "@/lib/supabaseClient"

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("")
  const [isEmailValid, setIsEmailValid] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  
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
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/update-password`,
      })
      
      if (error) {
        setError(error.message)
        return
      }
      
    setSubmitted(true)
    } catch (err) {
      setError("אירעה שגיאה בשליחת הבקשה")
    } finally {
      setIsLoading(false)
    }
  }
  
  return (
    <Card className="w-full shadow-xl">
      {!submitted ? (
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle className="text-2xl">איפוס סיסמה</CardTitle>
            <CardDescription>נשלח לך מייל עם קישור לאיפוס הסיסמה</CardDescription>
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
                {isLoading ? "שולח..." : "שליחת קישור לאיפוס"}
                {isEmailValid && !isLoading && <ArrowLeft className="h-5 w-5" />}
              </motion.span>
            </Button>
            
            <p className="text-sm text-center text-muted-foreground">
              <Link 
                href="/auth/login" 
                className="text-primary hover:text-primary/80 transition-colors font-medium inline-flex items-center gap-1"
              >
                <ArrowRight className="h-4 w-4" />
                חזרה למסך הכניסה
              </Link>
            </p>
          </CardFooter>
        </form>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="p-6 text-center"
        >
          <div className="mb-6">
            <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Mail className="h-6 w-6 text-primary" />
            </div>
            <h2 className="text-2xl font-semibold mb-2">בדוק את המייל שלך</h2>
            <p className="text-muted-foreground">
              שלחנו קישור לאיפוס הסיסמה לכתובת
              <br />
              <span className="font-medium text-foreground dir-ltr inline-block mt-1">{email}</span>
            </p>
          </div>
          
            <Button 
              variant="outline"
              className="w-full"
            onClick={() => window.location.href = "/auth/login"}
            >
            חזרה למסך הכניסה
            </Button>
        </motion.div>
      )}
    </Card>
  )
}