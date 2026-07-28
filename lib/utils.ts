import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDecimalHours(decimalHours: number): string {
  if (!decimalHours || isNaN(decimalHours) || decimalHours <= 0) return '0 mins'
  
  const totalMinutes = Math.round(decimalHours * 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  
  if (hours > 0 && minutes > 0) {
    return `${hours} hr${hours > 1 ? 's' : ''} ${minutes} min${minutes !== 1 ? 's' : ''}`
  } else if (hours > 0) {
    return `${hours} hr${hours > 1 ? 's' : ''}`
  } else {
    return `${minutes} min${minutes !== 1 ? 's' : ''}`
  }
}
