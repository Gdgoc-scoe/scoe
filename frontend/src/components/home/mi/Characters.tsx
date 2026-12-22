/*
 * Original GDGoC SCOE characters, drawn for this site in a bold comic style (thick black
 * outlines, flat Google colours, indigo shading). Small looping motions are CSS (see
 * characters in mi.css); big entrances are scroll-driven with GSAP in MiHome.
 */

const S = { stroke: '#000', strokeWidth: 7, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

/** "Byte" — the rocker robot, shredding a red </> guitar. */
export function RockerBot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 470" className={className} role="img" aria-label="Byte, the GDGoC SCOE robot, playing a guitar">
      {/* legs */}
      <g className="chr-stomp">
        <path d="M150 330 L128 430 L175 430 L188 340 Z" fill="#1d2a7a" {...S} />
        <path d="M232 340 L248 430 L296 430 L270 330 Z" fill="#1d2a7a" {...S} />
        <path d="M110 428 h74 v26 h-86 q0 -26 12 -26 Z" fill="#ea4335" {...S} />
        <path d="M240 428 h74 q12 0 12 26 h-86 Z" fill="#ea4335" {...S} />
        <path d="M140 372 l20 -10 M150 392 l22 -10" stroke="#ea4335" strokeWidth="6" strokeLinecap="round" />
        <path d="M262 372 l-20 -10 M256 392 l-22 -10" stroke="#ea4335" strokeWidth="6" strokeLinecap="round" />
      </g>
      {/* hoodie body */}
      <path d="M128 200 Q210 172 292 200 L304 342 Q210 362 116 342 Z" fill="#4285f4" {...S} />
      <path d="M128 200 Q150 280 122 340 L116 342 Z" fill="#2f63c9" />
      <path d="M178 196 Q210 238 242 196" fill="none" {...S} strokeWidth={6} />
      {/* head */}
      <g className="chr-headbang">
        <line x1="210" y1="64" x2="210" y2="28" {...S} />
        <circle className="chr-antenna" cx="210" cy="24" r="13" fill="#ea4335" {...S} />
        <rect x="132" y="62" width="156" height="128" rx="40" fill="#e8ecff" {...S} />
        <path d="M140 150 Q150 182 190 186 L170 188 Q136 184 136 140 Z" fill="#b9c2f2" />
        <rect x="150" y="92" width="120" height="64" rx="22" fill="#0d1350" {...S} strokeWidth={6} />
        <g className="chr-blink">
          <rect x="172" y="108" width="20" height="26" rx="4" fill="#fbbc04" />
          <rect x="228" y="108" width="20" height="26" rx="4" fill="#fbbc04" />
        </g>
        <path d="M120 112 q-18 6 -18 26 q0 20 18 24 Z" fill="#34a853" {...S} strokeWidth={6} />
        <path d="M300 112 q18 6 18 26 q0 20 -18 24 Z" fill="#34a853" {...S} strokeWidth={6} />
      </g>
      {/* guitar */}
      <g transform="rotate(-24 210 290)">
        <rect x="40" y="276" width="190" height="26" rx="6" fill="#f3d27a" {...S} strokeWidth={6} />
        <path d="M18 262 h40 l8 54 h-40 Z" fill="#111" {...S} strokeWidth={6} />
        <path d="M222 244 q40 -30 92 -6 q20 10 10 34 q36 4 38 34 q2 40 -62 50 q-60 8 -86 -40 q-14 -28 8 -72 Z" fill="#ea4335" {...S} />
        <path d="M244 262 q30 -16 64 -4" fill="none" stroke="#ff8a80" strokeWidth="8" strokeLinecap="round" />
        <text x="262" y="318" fontFamily="Anton, Impact, sans-serif" fontSize="34" fill="#fff" stroke="#000" strokeWidth="2" paintOrder="stroke">&lt;/&gt;</text>
        <g stroke="#fff" strokeWidth="2.5" opacity="0.9"><line x1="40" y1="284" x2="300" y2="284" /><line x1="40" y1="290" x2="300" y2="290" /><line x1="40" y1="296" x2="300" y2="296" /></g>
      </g>
      {/* fretting arm */}
      <path d="M132 214 Q86 240 88 290" fill="none" {...S} strokeWidth={26} />
      <path d="M132 214 Q86 240 88 290" fill="none" stroke="#4285f4" strokeWidth="14" strokeLinecap="round" />
      <circle cx="90" cy="294" r="18" fill="#e8ecff" {...S} strokeWidth={6} />
      {/* strumming arm */}
      <g className="chr-strum">
        <path d="M290 214 Q330 250 296 296" fill="none" {...S} strokeWidth={26} />
        <path d="M290 214 Q330 250 296 296" fill="none" stroke="#4285f4" strokeWidth="14" strokeLinecap="round" />
        <circle cx="292" cy="300" r="18" fill="#e8ecff" {...S} strokeWidth={6} />
        <path d="M278 312 l-12 16 l20 -4 Z" fill="#fbbc04" {...S} strokeWidth={4} />
      </g>
      {/* music notes */}
      <g className="chr-notes" fill="#fbbc04" {...S} strokeWidth={5}>
        <path d="M352 90 v-46 l34 -10 v46" fill="none" />
        <circle cx="344" cy="92" r="11" /><circle cx="378" cy="82" r="11" />
      </g>
    </svg>
  )
}

/** "Pounce" — the leaping robo-cat with Google-colour stripes. */
export function LeapCat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 560 360" className={className} role="img" aria-label="Pounce, a leaping robot cat">
      {/* tail */}
      <path className="chr-tail" d="M110 170 Q40 150 30 90 Q24 50 60 40" fill="none" {...S} strokeWidth={30} />
      <path className="chr-tail" d="M110 170 Q40 150 30 90 Q24 50 60 40" fill="none" stroke="#e8ecff" strokeWidth="16" strokeLinecap="round" />
      {/* back legs */}
      <path d="M150 200 L80 270 L60 300 L96 306 L120 280 L196 226 Z" fill="#c9d0f5" {...S} />
      <path d="M58 298 l-14 14 h44 l8 -10 Z" fill="#ea4335" {...S} strokeWidth={6} />
      {/* body */}
      <path d="M110 150 Q160 100 300 110 Q390 118 420 160 Q410 214 300 220 Q170 228 120 200 Q96 182 110 150 Z" fill="#e8ecff" {...S} />
      <path d="M120 196 Q200 222 300 214 Q380 208 414 172 Q404 210 300 220 Q170 228 120 200 Z" fill="#b9c2f2" />
      {/* stripes */}
      <path d="M190 116 q8 30 -6 56" fill="none" stroke="#4285f4" strokeWidth="16" strokeLinecap="round" />
      <path d="M240 110 q10 34 -4 66" fill="none" stroke="#ea4335" strokeWidth="16" strokeLinecap="round" />
      <path d="M290 112 q10 32 -2 62" fill="none" stroke="#fbbc04" strokeWidth="16" strokeLinecap="round" />
      <path d="M340 118 q8 28 -4 52" fill="none" stroke="#34a853" strokeWidth="16" strokeLinecap="round" />
      {/* front legs, reaching */}
      <path d="M370 190 L470 250 L500 250 L496 226 L404 166 Z" fill="#c9d0f5" {...S} />
      <path d="M340 200 L430 290 L462 292 L456 268 L372 186 Z" fill="#e8ecff" {...S} />
      <g fill="#fff" {...S} strokeWidth={5}>
        <path d="M496 236 l26 -6 l-4 12 l20 2 l-8 10 l14 8 l-30 4 Z" />
        <path d="M456 276 l26 -4 l-6 12 l20 4 l-10 8 l12 8 l-30 2 Z" />
      </g>
      {/* head */}
      <g className="chr-headbob">
        <path d="M392 92 L404 40 L432 80 Z" fill="#e8ecff" {...S} strokeWidth={6} />
        <path d="M470 82 L494 34 L500 92 Z" fill="#e8ecff" {...S} strokeWidth={6} />
        <path d="M402 62 L406 50 L420 72 Z M478 70 L490 50 L492 78 Z" fill="#ea4335" />
        <rect x="380" y="74" width="140" height="104" rx="38" fill="#e8ecff" {...S} />
        <rect x="396" y="98" width="108" height="48" rx="18" fill="#0d1350" {...S} strokeWidth={5} />
        <g className="chr-blink">
          <path d="M412 124 l16 -12 l4 14 Z" fill="#fbbc04" />
          <path d="M488 124 l-16 -12 l-4 14 Z" fill="#fbbc04" />
        </g>
        <path d="M430 160 q20 14 40 0" fill="none" {...S} strokeWidth={5} />
        <path d="M436 160 l6 10 l6 -10 M452 160 l6 10 l6 -10" fill="#fff" {...S} strokeWidth={3} />
        <path d="M524 120 h26 M520 134 h30 M372 120 h-26 M376 134 h-30" stroke="#000" strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* speed lines */}
      <g stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.85" className="chr-speed">
        <line x1="20" y1="230" x2="70" y2="226" /><line x1="6" y1="256" x2="52" y2="250" /><line x1="34" y1="204" x2="76" y2="202" />
      </g>
    </svg>
  )
}

/** "Jet" — the coin-juggling jetpack robot. */
export function CoinBot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 380" className={className} role="img" aria-label="Jet, a jetpack robot juggling coins">
      <g className="chr-flame">
        <path d="M112 300 q12 40 0 70 q-14 -30 -24 -40 q10 -10 24 -30 Z" fill="#fbbc04" {...S} strokeWidth={5} />
        <path d="M188 300 q-12 40 0 70 q14 -30 24 -40 q-10 -10 -24 -30 Z" fill="#fbbc04" {...S} strokeWidth={5} />
        <path d="M110 310 q6 22 0 38 M190 310 q-6 22 0 38" stroke="#ea4335" strokeWidth="8" strokeLinecap="round" fill="none" />
      </g>
      <rect x="86" y="200" width="44" height="100" rx="14" fill="#34a853" {...S} />
      <rect x="170" y="200" width="44" height="100" rx="14" fill="#34a853" {...S} />
      <path d="M96 170 Q150 150 204 170 L212 290 Q150 304 88 290 Z" fill="#fbbc04" {...S} />
      <path d="M96 170 Q108 240 92 288 L88 290 Z" fill="#e0a400" />
      <circle cx="150" cy="232" r="22" fill="#fff" {...S} strokeWidth={6} />
      <text x="150" y="244" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="30" fill="#ea4335">G</text>
      <g className="chr-juggle-l"><path d="M100 184 Q60 150 66 104" fill="none" {...S} strokeWidth={22} /><path d="M100 184 Q60 150 66 104" fill="none" stroke="#fbbc04" strokeWidth="10" strokeLinecap="round" /><circle cx="66" cy="98" r="15" fill="#e8ecff" {...S} strokeWidth={5} /></g>
      <g className="chr-juggle-r"><path d="M200 184 Q240 150 234 104" fill="none" {...S} strokeWidth={22} /><path d="M200 184 Q240 150 234 104" fill="none" stroke="#fbbc04" strokeWidth="10" strokeLinecap="round" /><circle cx="234" cy="98" r="15" fill="#e8ecff" {...S} strokeWidth={5} /></g>
      <rect x="98" y="62" width="104" height="96" rx="34" fill="#e8ecff" {...S} />
      <rect x="112" y="84" width="76" height="44" rx="16" fill="#0d1350" {...S} strokeWidth={5} />
      <g className="chr-blink"><circle cx="134" cy="106" r="8" fill="#34a853" /><circle cx="166" cy="106" r="8" fill="#34a853" /></g>
      <path d="M150 62 v-22" {...S} /><circle cx="150" cy="36" r="10" fill="#4285f4" {...S} strokeWidth={5} />
      {[0, 1, 2].map((k) => (
        <g key={k} className="chr-coin" style={{ animationDelay: `${k * -0.6}s` }}>
          <circle cx="150" cy="20" r="18" fill="#fbbc04" {...S} strokeWidth={5} />
          <circle cx="150" cy="20" r="9" fill="none" stroke="#e0a400" strokeWidth="4" />
        </g>
      ))}
    </svg>
  )
}

/** Big glossy coin for depth layers. */
export function BigCoin({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 120 120" className={className} style={style} aria-hidden="true">
      <ellipse cx="60" cy="64" rx="54" ry="52" fill="#b37a00" stroke="#000" strokeWidth="5" />
      <ellipse cx="60" cy="58" rx="54" ry="52" fill="#fbbc04" stroke="#000" strokeWidth="5" />
      <ellipse cx="60" cy="58" rx="38" ry="36" fill="none" stroke="#e0a400" strokeWidth="6" />
      <text x="60" y="76" textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize="48" fill="#b37a00">G</text>
      <path d="M26 40 q12 -20 34 -24" stroke="#fff6c4" strokeWidth="7" fill="none" strokeLinecap="round" />
    </svg>
  )
}
