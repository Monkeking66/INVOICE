"use client"

interface MoneyProps {
  amount: number
  currency?: string
  className?: string
}

export function Money({ amount, currency = 'ILS', className }: MoneyProps) {
  // Check if amount is a whole number (has no decimal part)
  const isWholeNumber = amount === Math.floor(amount);
  
  const formattedAmount = new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency,
    // Only show decimal places if there are actual decimal values
    minimumFractionDigits: isWholeNumber ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
  
  return (
    <span className={`numeric ${className}`}>
      {formattedAmount}
    </span>
  )
}