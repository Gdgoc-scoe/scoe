# Reference analysis — gdgc.aiktc.ac.in

Inspected in a browser at 1440 px and 390 px (homepage, Events, About, Teams, Achievements and Resources pages, team profile dialog), including the page markup and the site's compiled stylesheet. The frontend in `frontend/` started as a close recreation of that design and was then adapted to the GDG SCOE spec.

## 1. Homepage hierarchy (reference)

Header (logo + "Google Developer Groups / On Campus • college") → hero (multicolour "Google / Developer Group / on Campus" wordmark, constellation of nodes and floating balls, two CTAs) → stats marquee → gradient-bordered workshop countdown → "Recent Events" full-width carousel → curly-brace statement → "What we do" four cards → Vision band (circles left/right) → Mission numbered pills → Publication bookshelf → team section → social media (tilted phones + two opposing marquees) → footer (Google shapes + giant "GDG on Campus" wordmark) · floating bottom pill navigation.

**GDG SCOE order (spec):** hero → upcoming event → stats marquee → recent events → community intro → what we do (Learn/Build/Connect/Lead) → vision & mission → resources/publications → social → footer. The team section was removed from the homepage; the team now lives on About.

## 2. Components

Floating nav pill · gradient-border card (2 px padding on a 4-colour gradient) · flip-style countdown tiles · carousel with dots, arrows and progress bar · pill chips with dot · numbered mission pill rows · hex + rounded-square shape stacks · tilted phone mockups · marquee social cards · black-outlined "brutalist" cards (2 px neutral-900 border) used on inner pages · centred page header with gradient rule.

## 3. Typography and colour

- Typeface: Product Sans (via fonts.cdnfonts.com) → Google Sans fallback (bundled here via `@fontsource/google-sans`).
- Hero wordmark 88 px desktop / 44 px mobile, bold, tight tracking; section titles 30–48 px black weight; body 13–16 px.
- Google palette: `#4285f4`, `#ea4335`, `#fbbc05`, `#34a853`, darker text variants `#1a73e8`, `#188038`, `#d93025`, `#b06000`; tints `#e8f0fe`, `#e6f4ea`, `#fce8e6`, `#fef7e0`. Neutrals from Tailwind's neutral scale. Accent yellow buttons `#f6bd38` with a 2 px black border.

## 4. Motion

Hero stagger (fade-up 0.75 s, `cubic-bezier(.2,0,0,1)`), constellation fade-in, floating balls (`gentle-float` 3.5–6 s), pulsing blurred colour glows, 32 s linear marquees that pause on hover, scroll-reveal (`opacity` + 24 px translate), gradient scroll-progress bar, card lift on hover, spring-in footer shapes, Lenis smooth scrolling, page fade on route change. All are disabled under `prefers-reduced-motion`.

## 5. Responsive behaviour

Breakpoints are Tailwind's (`sm` 640, `md` 768, `lg` 1024). Mobile: constellation replaced by four drifting orbs, nav labels stack under icons, carousel arrows always visible (touch), phones hidden in the social section, cards stack to one column.

## 6. Assets

No reference images or photos were reused. Logos and shapes are re-drawn as SVG/CSS; event visuals without photos use generated SVG illustrations (`SlideArt`).

## 7. Adapted for GDG SCOE

Navigation (Home · Events · Arena · Leaderboard · About, glass pill with a blue→yellow→green ring), account menu top-right holding the theme selector, light/dark/system theming, every data section driven by the API and editable in the admin dashboard, plus the new Events detail, Arena, Leaderboard, Profile and Admin areas, built in the same visual language.
