"use client"

interface MoneyProps {
  amount: number
  currency?: string
  className?: string
}

export function Money({ amount, currency = 'ILS', className }: MoneyProps) {
  const formattedAmount = new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
  
  return (
    <span className={`numeric ${className}`}>
      {formattedAmount}
    </span>
  )
}