"use client"

import { format, isValid } from 'date-fns'
import { he } from 'date-fns/locale'

interface HebrewDateProps {
  date: Date | string | number
  format?: string
  className?: string
}

export function HebrewDate({ 
  date, 
  format: formatStr = 'dd/MM/yyyy', 
  className 
}: HebrewDateProps) {
  const dateObj = typeof date === 'string' || typeof date === 'number' 
    ? new Date(date) 
    : date
    
  if (!isValid(dateObj)) {
    return <span className={className}>תאריך לא תקין</span>
  }
  
  return (
    <time dateTime={dateObj.toISOString()} className={className}>
      {format(dateObj, formatStr, { locale: he })}
    </time>
  )
}