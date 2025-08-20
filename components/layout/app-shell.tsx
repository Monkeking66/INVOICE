"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import { 
  BarChart3, 
  Users, 
  FileText, 
  Mail, 
  Settings, 
  HelpCircle, 
  Menu, 
  X,
  LogOut
} from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

interface SidebarItem {
  title: string
  href: string
  icon: React.ReactNode
}

const sidebarItems: SidebarItem[] = [
  {
    title: "דשבורד",
    href: "/dashboard",
    icon: <BarChart3 className="h-5 w-5" />,
  },
  {
    title: "לקוחות",
    href: "/clients",
    icon: <Users className="h-5 w-5" />,
  },
  {
    title: "חשבוניות",
    href: "/invoices",
    icon: <FileText className="h-5 w-5" />,
  },
  // Email logs removed in demo
  {
    title: "הגדרות",
    href: "/settings",
    icon: <Settings className="h-5 w-5" />,
  },
  {
    title: "עזרה",
    href: "/help",
    icon: <HelpCircle className="h-5 w-5" />,
  },
]

interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const handleLogout = () => {
    // Demo: no real logout
    alert('התנתקת (דמו)')
  }
  
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="h-16 border-b flex items-center px-4 sticky top-0 bg-background z-10">
        <button
          className="lg:hidden mr-2 focus-ring rounded-full p-2"
          onClick={() => setSidebarOpen(true)}
          aria-label="פתח תפריט"
        >
          <Menu className="h-5 w-5" />
        </button>
        
        <div className="flex items-center gap-2 font-semibold text-xl">
          <FileText className="h-6 w-6" />
          <span>Invoice Nudger</span>
        </div>
        
        <div className="mr-auto flex items-center gap-4">
          <Avatar>
            <AvatarFallback>טש</AvatarFallback>
          </Avatar>
        </div>
      </header>
      
      <div className="flex flex-1">
        {/* Sidebar for desktop */}
        <aside className="hidden lg:flex flex-col border-l w-64 p-4 sticky top-16 h-[calc(100vh-4rem)]">
          <nav className="space-y-1 flex-1">
            {sidebarItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-xl transition-colors",
                  pathname === item.href
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted"
                )}
              >
                {item.icon}
                <span>{item.title}</span>
              </Link>
            ))}
          </nav>
          
          <div>
            <button onClick={handleLogout} className="flex w-full items-center gap-3 px-3 py-2 rounded-xl text-muted-foreground hover:bg-muted transition-colors">
              <LogOut className="h-5 w-5" />
              <span>התנתק</span>
            </button>
          </div>
        </aside>
        
        {/* Mobile sidebar */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              <motion.div
                className="fixed inset-0 bg-black/50 z-50 lg:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSidebarOpen(false)}
              />
              <motion.aside
                className="fixed inset-y-0 right-0 bg-background w-3/4 max-w-xs z-50 border-l p-4 flex flex-col lg:hidden"
                initial={{ x: 100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 100, opacity: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 font-semibold">
                    <FileText className="h-5 w-5" />
                    <span>Invoice Nudger</span>
                  </div>
                  <button
                    className="p-2 rounded-full hover:bg-muted transition-colors"
                    onClick={() => setSidebarOpen(false)}
                    aria-label="סגור תפריט"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                
                <nav className="space-y-1 flex-1">
                  {sidebarItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-xl transition-colors",
                        pathname === item.href
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-muted"
                      )}
                      onClick={() => setSidebarOpen(false)}
                    >
                      {item.icon}
                      <span>{item.title}</span>
                    </Link>
                  ))}
                </nav>
                
                <div>
                  <button onClick={handleLogout} className="flex w-full items-center gap-3 px-3 py-2 rounded-xl text-muted-foreground hover:bg-muted transition-colors">
                    <LogOut className="h-5 w-5" />
                    <span>התנתק</span>
                  </button>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>
        
        {/* Main content */}
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}