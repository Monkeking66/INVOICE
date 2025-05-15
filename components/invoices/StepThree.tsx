import React from 'react'
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useInvoiceCreation } from './InvoiceCreationContext'
import { Textarea } from '@/components/ui/textarea'

export function StepThree() {
  const { state, dispatch } = useInvoiceCreation()
  
  // Handler functions
  const handlePrevStep = () => {
    dispatch({ type: 'PREV_STEP' })
  }
  
  const handleNextStep = () => {
    // Validate required fields
    if (!state.paymentMethod) {
      dispatch({ type: 'SET_ERROR', payload: 'יש לבחור אופן תשלום' })
      return
    }
    
    // Proceed to next step
    dispatch({ type: 'NEXT_STEP' })
  }
  
  // Update handlers
  const handlePaymentMethodChange = (value: string) => {
    dispatch({ 
      type: 'SET_PAYMENT_TERMS', 
      payload: { paymentMethod: value } 
    })
  }
  
  const handleReminderChange = (field: 'reminder1' | 'reminder2' | 'reminder3', value: string) => {
    const payload: { [key: string]: string } = { [field]: value }
    
    // If changing reminder1, reset reminder2 and reminder3
    if (field === 'reminder1') {
      payload.reminder2 = ''
      payload.reminder3 = ''
    }
    
    // If changing reminder2, reset reminder3
    if (field === 'reminder2') {
      payload.reminder3 = ''
    }
    
    dispatch({ 
      type: 'SET_PAYMENT_TERMS', 
      payload 
    })
  }
  
  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    dispatch({
      type: 'SET_INVOICE_DETAILS',
      payload: { description: e.target.value }
    })
  }
  
  // Helper function to get reminder options
  const getReminderOptions = (max: number) => {
    return Array.from({ length: max }, (_, i) => i + 1)
  }
  
  // Define max days for each reminder
  const reminder1Max = 7
  const reminder2Max = state.reminder1 ? Math.max(1, Number(state.reminder1) - 1) : 7
  const reminder3Max = state.reminder2 ? Math.max(1, Number(state.reminder2) - 1) : (state.reminder1 ? Math.max(1, Number(state.reminder1) - 1) : 7)
  
  return (
    <>
      <CardHeader>
        <CardTitle className="text-right">תנאי תשלום</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-right text-base mb-4">
          <p>צעד 3 מתוך 4: הגדר את תנאי התשלום ואופן התשלום</p>
        </div>
        
        {/* Payment Method */}
        <div className="space-y-2">
          <Label htmlFor="payment-method" className="text-right block">אופן תשלום</Label>
          <Select value={state.paymentMethod} onValueChange={handlePaymentMethodChange} dir="rtl">
            <SelectTrigger id="payment-method" className="text-right">
              <SelectValue placeholder="בחר אופן תשלום" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="bank_transfer" className="text-right">העברה בנקאית</SelectItem>
              <SelectItem value="credit_card" className="text-right">אשראי</SelectItem>
              <SelectItem value="cash" className="text-right">מזומן</SelectItem>
              <SelectItem value="check" className="text-right">צ׳ק</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {/* Reminders */}
        <div className="space-y-2">
          <Label className="text-right block">תזכורות (עד 3)</Label>
          <div className="flex flex-col gap-2">
            {/* Reminder 1 */}
            <div className="flex-1">
              <Select 
                value={state.reminder1} 
                onValueChange={(value) => handleReminderChange('reminder1', value)}
                dir="rtl"
              >
                <SelectTrigger className="text-right">
                  <SelectValue placeholder="תזכורת ראשונה (לא חובה)" />
                </SelectTrigger>
                <SelectContent>
                  {getReminderOptions(reminder1Max).map(day => (
                    <SelectItem key={day} value={String(day)} className="text-right">
                      {day === 1 ? "יום לפני" : `${day} ימים לפני`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Reminder 2 */}
            <div className="flex-1">
              <Select 
                value={state.reminder2} 
                onValueChange={(value) => handleReminderChange('reminder2', value)} 
                dir="rtl" 
                disabled={!state.reminder1}
              >
                <SelectTrigger className="text-right">
                  <SelectValue placeholder="תזכורת שניה (לא חובה)" />
                </SelectTrigger>
                <SelectContent>
                  {state.reminder1 && getReminderOptions(reminder2Max).map(day => (
                    <SelectItem key={day} value={String(day)} className="text-right">
                      {day === 1 ? "יום לפני" : `${day} ימים לפני`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Reminder 3 */}
            <div className="flex-1">
              <Select 
                value={state.reminder3} 
                onValueChange={(value) => handleReminderChange('reminder3', value)} 
                dir="rtl" 
                disabled={!state.reminder2}
              >
                <SelectTrigger className="text-right">
                  <SelectValue placeholder="תזכורת שלישית (לא חובה)" />
                </SelectTrigger>
                <SelectContent>
                  {state.reminder2 && getReminderOptions(reminder3Max).map(day => (
                    <SelectItem key={day} value={String(day)} className="text-right">
                      {day === 1 ? "יום לפני" : `${day} ימים לפני`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        
        {/* Notes Field */}
        <div className="space-y-2 mt-6 p-4 border rounded-md border-gray-200 bg-gray-50">
          <Label htmlFor="notes" className="text-right block font-medium">הערות</Label>
          <Textarea
            id="notes"
            value={state.description}
            onChange={handleDescriptionChange}
            placeholder="הערות נוספות לחשבונית או לתנאי התשלום..."
            rows={4}
            className="text-right bg-white"
            dir="rtl"
          />
        </div>
        
        {/* Error Message */}
        {state.error && (
          <div className="text-red-600 text-right text-sm mt-2">{state.error}</div>
        )}
        
        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8">
          <Button variant="outline" onClick={handlePrevStep}>
            חזור
          </Button>
          
          <Button onClick={handleNextStep}>
            המשך לתצוגה מקדימה
          </Button>
        </div>
      </CardContent>
    </>
  )
} 