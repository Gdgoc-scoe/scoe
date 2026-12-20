/** Main site sections, shared by the header, the full-screen menu and the footer. */
export const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/events', label: 'Events', end: false },
  { to: '/arena', label: 'Arena', end: false },
  { to: '/leaderboard', label: 'Leaderboard', end: false },
  { to: '/rewards', label: 'Rewards', end: false },
  { to: '/about', label: 'About', end: false },
] as const
