import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** shadcn-style class merger, used by components installed from registries (React Bits Pro). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
