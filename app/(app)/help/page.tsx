"use client"

import { useState } from "react"
import { PageTransition } from "@/components/ui/page-transition"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Search, MessageSquare } from "lucide-react"
import { Confetti } from "@/components/ui/confetti"

const faqItems = [
  {
    question: "איך שולחים תזכורת ללקוח?",
    answer: "ניתן לשלוח תזכורת ללקוח בשתי דרכים: 1) מדף החשבוניות - לחץ על כפתור התזכורת ליד החשבונית הרצויה. 2) מדף הלקוח - בחר את החשבונית ולחץ על 'שלח תזכורת'."
  },
  {
    question: "איך מגדירים תזכורות אוטומטיות?",
    answer: "עבור להגדרות > תבניות מייל > הגדרות שליחה. שם תוכל להפעיל תזכורות אוטומטיות ולקבוע את המועדים לשליחת התזכורות."
  },
  {
    question: "האם ניתן להתאים אישית את תבנית המייל?",
    answer: "כן! עבור להגדרות > תבניות מייל. שם תוכל לערוך את תבנית המייל ולהשתמש במשתנים דינמיים כמו שם הלקוח, מספר החשבונית וכו'."
  },
  {
    question: "איך מוסיפים לקוח חדש?",
    answer: "לחץ על כפתור '+ לקוח חדש' בדף הלקוחות. מלא את פרטי הלקוח כולל שם, אימייל וטלפון. ניתן גם להוסיף לקוח חדש בזמן יצירת חשבונית."
  },
  {
    question: "איך מייצאים דוחות?",
    answer: "בכל דף טבלה (חשבוניות, לקוחות, היסטוריית מיילים) יש כפתור 'ייצא' שמאפשר להוריד את הנתונים בפורמט Excel או CSV."
  }
]

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [showConfetti, setShowConfetti] = useState(false)
  const [contactFormSubmitted, setContactFormSubmitted] = useState(false)
  
  const filteredFaq = faqItems.filter(item =>
    item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.answer.toLowerCase().includes(searchQuery.toLowerCase())
  )
  
  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setContactFormSubmitted(true)
    setShowConfetti(true)
  }
  
  return (
    <PageTransition>
      <div className="space-y-6" dir="rtl">
        {showConfetti && <Confetti />}
        
        <div className="flex justify-between items-center">
          <h1 className="page-heading mb-0">עזרה ותמיכה</h1>
          <Dialog>
            <DialogTrigger asChild>
              <Button className="flex flex-row-reverse items-center">
                <MessageSquare className="h-4 w-4 mr-2 ml-0" />
                צור קשר
              </Button>
            </DialogTrigger>
            <DialogContent>
              {!contactFormSubmitted ? (
                <>
                  <DialogHeader>
                    <DialogTitle className="text-right">צור קשר עם התמיכה</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="subject" className="block text-right">נושא</Label>
                      <Input id="subject" required className="text-right" dir="rtl" />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="message" className="block text-right">הודעה</Label>
                      <Textarea 
                        id="message" 
                        required
                        rows={5}
                        className="text-right"
                        dir="rtl"
                      />
                    </div>
                    
                    <Button type="submit" className="w-full">
                      שלח הודעה
                    </Button>
                  </form>
                </>
              ) : (
                <div className="text-center py-6">
                  <div className="mx-auto w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center mb-4">
                    <MessageSquare className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">
                    הודעתך התקבלה!
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    נחזור אליך בהקדם האפשרי.
                  </p>
                  <Button 
                    variant="outline"
                    onClick={() => setContactFormSubmitted(false)}
                  >
                    שלח הודעה נוספת
                  </Button>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
        
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input 
                placeholder="חיפוש בשאלות נפוצות..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10 text-right"
                dir="rtl"
              />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-right">שאלות נפוצות</CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full text-right">
              {filteredFaq.map((item, index) => (
                <AccordionItem key={index} value={`item-${index}`} className="text-right">
                  <AccordionTrigger className="text-right justify-end flex-row-reverse">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-right">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  )
}