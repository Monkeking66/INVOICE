"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Mail, RefreshCw, ArrowRight } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

export default function VerifyEmailPage() {
  const router = useRouter();
  const [isVerified, setIsVerified] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [email, setEmail] = useState("");
  
  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/auth/login");
        return;
      }
      setEmail(session.user.email || "");
    };
    
    checkSession();
  }, []);
  
  const checkVerification = async () => {
    setIsChecking(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user.email_confirmed_at) {
        setIsVerified(true);
        setTimeout(() => {
          router.push("/onboarding");
        }, 2000);
      }
    } finally {
      setIsChecking(false);
    }
  };
  
  return (
    <Card className="w-full shadow-xl" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="p-8 text-center"
      >
        <div className="mb-8">
          <motion.div 
            className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.3 }}
          >
            <Mail className="h-8 w-8 text-primary" />
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.3 }}
          >
            <h2 className="text-2xl font-semibold mb-2">אימות כתובת מייל</h2>
            <p className="text-muted-foreground mb-2">
              שלחנו לך מייל עם קישור לאימות החשבון
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              לכתובת
              <br />
              <span className="font-medium text-foreground inline-block mt-1" dir="ltr">{email}</span>
            </p>
          </motion.div>
          
          {isVerified ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-success/10 text-success rounded-lg p-4 flex items-center justify-center gap-2"
            >
              <ArrowRight className="h-5 w-5" />
              מעביר אותך להמשך התהליך...
            </motion.div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                לא קיבלת את המייל? בדוק בתיבת הספאם או
                <Button 
                  variant="link" 
                  className="text-primary hover:text-primary/80 transition-colors px-1"
                  onClick={() => router.push("/auth/login")}
                >
                  נסה להירשם שוב
                </Button>
              </p>
              
              <Button
                variant="outline"
                className="w-full"
                onClick={checkVerification}
                disabled={isChecking}
              >
                <motion.span
                  className="flex items-center gap-2"
                  animate={isChecking ? { rotate: 360 } : {}}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                >
                  <RefreshCw className={`h-4 w-4 ${isChecking ? "" : "opacity-50"}`} />
                  {isChecking ? "בודק..." : "בדוק אם המייל אומת"}
                </motion.span>
              </Button>
            </div>
          )}
        </div>
      </motion.div>
    </Card>
  );
} 