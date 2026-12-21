import type { ReactNode } from 'react'

/** The image rounds' place: a safelight, and a bench with the baths on it. */
export function DarkroomScene() {
  return (
    <>
      <div className="dr-glow" />
      <svg className="dr-lamp" viewBox="0 0 120 150">
        <path className="dr-cord" d="M60 0v70" />
        <path className="dr-shade" d="M50 66h20l6 14h-32zM38 82q22-14 44 0l24 36H14z" />
        <ellipse className="dr-bulb" cx="60" cy="118" rx="46" ry="9" />
      </svg>
      <svg className="dr-bench" viewBox="0 0 1200 150" preserveAspectRatio="xMidYMax slice">
        <path d="M0 118h1200v32H0z" />
        <path d="M60 118V62l12-14V34h22v14l12 14v56zM124 118V74l10-10V52h18v12l10 10v44zM182 118V54l14-14V22h20v18l14 14v64z" />
        <path d="M400 88h250l-16 30H416zM690 88h210l-16 30H706z" />
        <path d="M960 118V96h36V36h-8V20h84v16h-8v60h36v22zM1012 36v60h36V36z" fillRule="evenodd" />
        <path className="dr-label" d="M66 74h34v24H66zM128 84h30v18h-30zM188 66h36v26h-36z" />
        <path className="dr-wet" d="M412 92h226l-3 6H415zM702 92h186l-3 6H705z" />
      </svg>
    </>
  )
}

/** A photographic print, pegged to the drying line. */
export function Print({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`dr-print ${className}`}>
      <Peg />
      {children}
    </div>
  )
}

export function Peg() {
  return (
    <svg className="dr-peg" viewBox="0 0 16 44" aria-hidden>
      <path fill="#c99a63" d="M2 2q0-2 2-2h3v44H5q-2 0-2-3z" />
      <path fill="#a97a45" d="M14 2q0-2-2-2H9v44h2q2 0 2-3z" />
      <path fill="#d9dde4" d="M1 17h14v4H1z" />
    </svg>
  )
}

/** An instant camera that keeps trying to print. */
export function Camera() {
  return (
    <div className="dr-camera" aria-hidden>
      <div className="dr-eject">
        <i />
      </div>
      <svg viewBox="0 0 260 190">
        <path className="dr-body" d="M40 22q3-14 18-14h144q15 0 18 14l12 74h8q12 0 12 12v58q0 16-16 16H24q-16 0-16-16v-58q0-12 12-12h8z" />
        <path className="dr-face" d="M28 96h204l-12-74q-3-14-18-14H58q-15 0-18 14z" />
        <path className="dr-front" d="M8 108q0-12 12-12h220q12 0 12 12v28H8z" />
        <path fill="var(--accent)" d="M122 118h16v64h-16z" />
        <path fill="var(--accent-2)" d="M138 118h8v64h-8z" />
        <path fill="var(--dr-pop)" d="M114 118h8v64h-8z" />
        <rect className="dr-slot" x="50" y="160" width="160" height="9" rx="4" />
        <rect className="dr-flash" x="50" y="24" width="50" height="30" rx="5" />
        <path className="dr-flash-lines" d="M58 26v26M66 26v26M74 26v26M82 26v26M90 26v26" />
        <rect className="dr-eye" x="176" y="24" width="32" height="26" rx="5" />
        <circle className="dr-button" cx="36" cy="122" r="11" />
        <circle className="dr-ring" cx="130" cy="84" r="50" />
        <circle className="dr-ring-in" cx="130" cy="84" r="40" />
        <g transform="translate(130 84) scale(.62)">
          <circle r="50" className="dr-glass" />
          {Array.from({ length: 6 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 60})`}>
              <path className="lv-blade" d="M0 0L41 0L20.5 35.5Z" />
            </g>
          ))}
        </g>
        <path className="dr-shine" d="M100 66q8-18 26-20" />
      </svg>
    </div>
  )
}
