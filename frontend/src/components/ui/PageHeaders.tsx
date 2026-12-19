import type { ReactNode } from 'react'

/** Centered page intro used by About and Achievements (pill eyebrow, big title, gradient rule). */
export function CenteredPageHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: ReactNode; subtitle: ReactNode }) {
  return (
    <div className="relative w-full overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none opacity-70 dark:opacity-40"
        aria-hidden="true"
        style={{
          backgroundImage:
            'radial-gradient(at 20% 30%, #4285f40d 0%, #0000 50%), radial-gradient(at 80% 20%, #ea43350a 0%, #0000 50%), radial-gradient(at 60% 80%, #34a8530a 0%, #0000 50%), radial-gradient(at 30% 70%, #fbbc040a 0%, #0000 50%)',
        }}
      />
      <div className="relative max-w-5xl mx-auto px-4 pt-10 sm:pt-14 pb-10 sm:pb-14 flex flex-col items-center text-center">
        <span className="reveal inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-[10px] sm:text-[11px] font-bold text-neutral-700 dark:text-neutral-300 tracking-wider uppercase shadow-xs">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4285f4]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#ea4335]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#fbbc04]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#34a853]" />
          </span>
          {eyebrow}
        </span>
        <h1 className="reveal stagger-2 mt-4 text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-tight text-neutral-950 dark:text-white leading-[1.08] font-google">{title}</h1>
        <p className="reveal stagger-3 mt-4 text-sm sm:text-[15px] text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-xl">{subtitle}</p>
        <div className="reveal stagger-4 mt-6 h-[3px] w-14 rounded-full bg-linear-to-r from-[#4285f4] via-[#ea4335] via-[#fbbc04] to-[#34a853]" />
      </div>
    </div>
  )
}

/** "M Meet → ⌃⌃⌃ ✳" doodle row used above left-aligned page titles (Teams, Resources). */
export function DoodleRow({ word }: { word: string }) {
  const colors = ['#ea4335', '#fbbc05', '#34a853', '#4285f4', '#ea4335', '#4285f4']
  return (
    <div className="flex flex-wrap items-center gap-3.5 mb-6" aria-hidden="true">
      <span className="inline-flex items-center gap-1.5">
        <span className="w-3.5 h-7 rounded-full rotate-[24deg] bg-linear-to-br from-[#fb7185] to-[#e11d48] shadow-[0_2px_4px_#e11d4833]" />
        <span className="w-3.5 h-7 rounded-full -rotate-[24deg] bg-linear-to-br from-[#fb7185] to-[#e11d48] shadow-[0_2px_4px_#e11d4833]" />
      </span>
      <span className="text-2xl font-extrabold tracking-tight inline-flex">
        {word.split('').map((c, i) => (
          <span key={i} style={{ color: colors[i % colors.length] }}>
            {c}
          </span>
        ))}
      </span>
      <svg width="36" height="16" viewBox="0 0 36 16" fill="none" className="text-neutral-800 dark:text-neutral-300">
        <path d="M2 8h30m0 0-6-6m6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <svg width="40" height="14" viewBox="0 0 40 14" fill="none" className="text-neutral-800 dark:text-neutral-300">
        <path d="M2 11 7 4l5 7 5-7 5 7 5-7 5 7 5-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-neutral-800 dark:text-neutral-300">
        <path d="M10 1v18M1 10h18M3.6 3.6l12.8 12.8M16.4 3.6 3.6 16.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </div>
  )
}

/** Dashed empty-state box, as used by the reference's events page. */
export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="text-center bg-neutral-50 dark:bg-neutral-900/60 border-[1.5px] border-dashed border-neutral-200 dark:border-neutral-700 rounded-2xl max-w-lg mx-auto px-5 py-10">
      <div className="mx-auto mb-4 grid grid-cols-2 gap-1 w-10 h-10 rotate-12" aria-hidden="true">
        <span className="rounded-md bg-[#ea4335]" />
        <span className="rounded-md bg-[#34a853]" />
        <span className="rounded-md bg-[#4285f4]" />
        <span className="rounded-md bg-[#fbbc05]" />
      </div>
      <h3 className="text-[17px] font-extrabold text-neutral-900 dark:text-white">{title}</h3>
      <div className="mt-1.5 text-[13px] text-neutral-500 dark:text-neutral-400 leading-relaxed">{children}</div>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}
