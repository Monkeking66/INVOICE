"use client"

import { PageTransition } from "@/components/ui/page-transition"
import { FileText } from "lucide-react"
import Link from "next/link"
import { motion } from "framer-motion"

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-muted/20" dir="rtl">
        <motion.header 
          className="container mx-auto px-6 py-6"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <Link href="/" className="inline-block">
            <motion.div 
              className="flex items-center gap-3"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              <div className="h-10 w-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/20">
                <FileText className="h-5 w-5" />
              </div>
              <span className="font-semibold text-lg">Invoice Nudger</span>
            </motion.div>
          </Link>
        </motion.header>
        
        <motion.main 
          className="container mx-auto px-6 flex-1 py-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5, ease: "easeOut" }}
        >
          {children}
        </motion.main>
      </div>
    </PageTransition>
  )
}