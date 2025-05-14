"use client"

import { cn } from "@/lib/utils"

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {}

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  )
}

export function SkeletonCard() {
  return (
    <div className="card space-y-3">
      <Skeleton className="h-6 w-1/3" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  )
}

export function SkeletonTable() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4 py-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-8 w-32 mr-auto" />
      </div>
      
      {Array(5).fill(0).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-4 border-b">
          <Skeleton className="h-6 w-8" />
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-24 mr-auto" />
          <Skeleton className="h-6 w-24" />
        </div>
      ))}
    </div>
  )
}