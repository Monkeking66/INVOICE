"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { PageTransition } from "@/components/ui/page-transition"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { FileText, ArrowLeft } from "lucide-react"

export default function Home() {
  const [hoveredButton, setHoveredButton] = useState<string | null>(null)
  
  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <motion.div
          className="max-w-md w-full mx-auto text-center"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <motion.div 
            className="mb-10 flex justify-center"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5, ease: "easeOut" }}
          >
            <div className="h-20 w-20 rounded-3xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/20">
              <FileText className="h-10 w-10" />
            </div>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.5, ease: "easeOut" }}
          >
            <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              ברוכים הבאים ל-Invoice Nudger
            </h1>
            <p className="text-lg text-muted-foreground mb-10">
            המערכת המתקדמת לניהול חשבוניות, מעקב אחר תשלומים ושליחת תזכורות אוטומטיות ללקוחות.
          </p>
          </motion.div>
          
          <div className="space-y-4">
            <Link href="/auth/login" className="block">
              <Button 
                className="w-full text-base py-6 shadow-lg shadow-primary/10 hover:shadow-primary/20 transition-all duration-300"
                size="lg"
                onMouseEnter={() => setHoveredButton("login")}
                onMouseLeave={() => setHoveredButton(null)}
              >
                כניסה למערכת
                <motion.div 
                  animate={{ x: hoveredButton === "login" ? 0 : 10, opacity: hoveredButton === "login" ? 1 : 0 }}
                  transition={{ duration: 0.2 }}
                    className="mr-2"
                  >
                  <ArrowLeft className="h-5 w-5" />
                </motion.div>
              </Button>
            </Link>
            
            <Link href="/auth/signup" className="block">
              <Button 
                variant="outline" 
                className="w-full text-base py-6 hover:bg-primary/5 transition-all duration-300"
                size="lg"
                onMouseEnter={() => setHoveredButton("signup")}
                onMouseLeave={() => setHoveredButton(null)}
              >
                הרשמה
                <motion.div 
                  animate={{ x: hoveredButton === "signup" ? 0 : 10, opacity: hoveredButton === "signup" ? 1 : 0 }}
                  transition={{ duration: 0.2 }}
                    className="mr-2"
                  >
                  <ArrowLeft className="h-5 w-5" />
                </motion.div>
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </PageTransition>
  )
}