/** The lobby's place: a row of cabinets against the wall, on proper arcade carpet. */
export function Arcade() {
  return (
    <div className="ar-hall" aria-hidden>
      <div className="ar-cabinets">
        {SCREENS.concat(SCREENS).map((screen, i) => (
          <Cabinet key={i} screen={screen} second={i % 2 === 1} />
        ))}
      </div>
      <Carpet />
    </div>
  )
}

/* What is playing on each machine, as pixels on a 10 by 8 screen. */
const SCREENS = [
  'M1 1h2v1H1zM5 1h2v1H5zM2 3h2v1H2zM6 3h2v1H6zM4 6h2v1H4zM5 5h1v1H5z',
  'M1 1h1v4H1zM8 3h1v4H8zM4 3h1v1H4zM5 0h1v1H5zM5 5h1v1H5zM5 7h1v1H5z',
  'M4 0h2v2H4zM5 2h2v1H5zM0 6h3v2H0zM3 7h4v1H3zM7 5h1v3H7zM8 7h2v1H8z',
  'M1 1h3v3H1zM5 2h1v1H5zM7 2h1v1H7zM9 2h1v1H9zM1 6h7v1H1z',
]

function Cabinet({ screen, second }: { screen: string; second: boolean }) {
  return (
    <svg viewBox="0 0 22 38" shapeRendering="crispEdges" data-second={second || undefined}>
      <path className="ar-side" d="M2 0h18v2h1v7h-1v10h2v5h-1v14H1V24H0v-5h2V9H1V2h1z" />
      <path className="ar-sign" d="M3 1h16v6H3z" />
      <path className="ar-sign-text" d="M5 3h2v2H5zM8 3h3v2H8zM12 3h1v2h-1zM14 3h3v2h-3z" />
      <path className="ar-bezel" d="M4 8h14v11H4z" />
      <path className="ar-tube" d="M5 9h12v9H5z" />
      <g transform="translate(6 9.5)" className="ar-pixels">
        <path d={screen} />
      </g>
      <path className="ar-deck" d="M2 20h18v3H2z" />
      <path className="ar-stick" d="M5 18h2v2H5zM12 20h2v1h-2zM15 20h2v1h-2z" />
      <path className="ar-door" d="M7 27h8v8H7z" />
      <path className="ar-coin" d="M9 29h1v2H9zM12 29h1v2h-1z" />
    </svg>
  )
}

function Carpet() {
  return (
    <div className="ar-floor">
      <svg width="100%" height="100%">
        <pattern id="ar-carpet" width="180" height="150" patternUnits="userSpaceOnUse">
          <g fill="none" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
            <path stroke="var(--accent)" d="M14 38q12-26 24 0t24 0t24 0" />
            <path stroke="var(--accent-2)" d="M112 22l14 18l14-18l14 18l14-18" />
            <path stroke="var(--ar-pop)" d="M104 118a19 19 0 1 1 26 18" />
            <path stroke="var(--accent-2)" d="M24 92l34 10l-26 24z" />
          </g>
          <path fill="var(--ar-pop)" d="M84 62h13v13H84z" />
          <circle fill="var(--accent)" cx="158" cy="86" r="8" />
          <circle fill="var(--accent-2)" cx="76" cy="138" r="5" />
          <circle fill="var(--ar-pop)" cx="8" cy="70" r="5" />
        </pattern>
        <rect width="100%" height="100%" fill="url(#ar-carpet)" />
      </svg>
    </div>
  )
}
