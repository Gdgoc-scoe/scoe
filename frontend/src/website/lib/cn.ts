export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

/** Google brand colours, in the order the reference cycles through for multi-colour words. */
export const GOOGLE_CYCLE = ['#4285f4', '#ea4335', '#fbbc05', '#4285f4', '#34a853', '#ea4335'] as const
