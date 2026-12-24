import type { Project } from "@/data/projects";

const T = { fontFamily: "var(--font-inter), system-ui, sans-serif" } as const;
const SHIRT = "M60 20 L90 30 Q100 44 110 30 L140 20 L182 56 L156 80 L142 70 L142 172 L58 172 L58 70 L44 80 L18 56 Z";

function Clothing() {
  return (
    <g style={T}>
      <rect width="800" height="500" fill="#F3F0EB" />
      <text x="44" y="56" fontSize="20" fontWeight="600" letterSpacing="5" fill="#2A2A28">NORD</text>
      {["Women", "Men", "Journal", "Bag"].map((l, i) => <text key={l} x={520 + i * 62} y="54" fontSize="12" fill="#6B6862">{l}</text>)}
      <line x1="44" y1="84" x2="756" y2="84" stroke="#DDD8CF" />
      <text x="44" y="200" fontSize="46" fontWeight="500" letterSpacing="-1.5" fill="#2A2A28">Simple lines,</text>
      <text x="44" y="254" fontSize="46" fontWeight="500" letterSpacing="-1.5" fill="#2A2A28">made to last.</text>
      <text x="44" y="296" fontSize="14" fill="#6B6862">The new season, in six quiet colours.</text>
      <rect x="44" y="326" width="176" height="42" rx="21" fill="#2A2A28" />
      <text x="132" y="352" fontSize="13" textAnchor="middle" fill="#fff">Shop the collection</text>
      <rect x="470" y="108" width="286" height="340" rx="14" fill="#E2D9CC" />
      <g transform="translate(493 150) scale(1.2)"><path d={SHIRT} fill="#34402F" /></g>
      {[0, 1, 2].map((i) => <g key={i} transform={`translate(${44 + i * 86} 404) scale(0.28)`}><path d={SHIRT} fill={["#34402F", "#B9A58C", "#8A8F98"][i]} /></g>)}
    </g>
  );
}
function Restaurant() {
  return (
    <g style={T}>
      <rect width="800" height="500" fill="#1C1511" />
      <text x="44" y="56" fontSize="22" fontStyle="italic" fill="#F4E9DC" style={{ fontFamily: "var(--font-instrument), Georgia, serif" }}>Ember &amp; Salt</text>
      {["Menu", "Story", "Visit"].map((l, i) => <text key={l} x={610 + i * 54} y="54" fontSize="12" fill="#BFAE9C">{l}</text>)}
      <text x="44" y="190" fontSize="52" fill="#F4E9DC" letterSpacing="-1" style={{ fontFamily: "var(--font-instrument), Georgia, serif" }}>Slow food,</text>
      <text x="44" y="250" fontSize="52" fontStyle="italic" fill="#E0A560" style={{ fontFamily: "var(--font-instrument), Georgia, serif" }}>warm room.</text>
      {[["Charred greens", 330], ["Wood-fired bread", 366], ["Slow-cooked lamb", 402]].map(([n, y]) => (
        <g key={n as string}><text x="44" y={y as number} fontSize="14" fill="#F4E9DC">{n}</text><line x1="190" y1={(y as number) - 5} x2="300" y2={(y as number) - 5} stroke="#4A3B30" strokeDasharray="2 4" /></g>
      ))}
      <rect x="44" y="428" width="150" height="40" rx="20" fill="#E0A560" />
      <text x="119" y="453" fontSize="13" fontWeight="500" textAnchor="middle" fill="#1C1511">Reserve a table</text>
      <circle cx="590" cy="270" r="170" fill="#271D17" />
      <circle cx="590" cy="270" r="140" fill="#F4E9DC" />
      <circle cx="590" cy="270" r="96" fill="#D9A25E" />
      <circle cx="560" cy="250" r="22" fill="#7C9A62" /><circle cx="620" cy="290" r="18" fill="#7C9A62" /><circle cx="600" cy="236" r="12" fill="#A33B2A" /><circle cx="556" cy="298" r="10" fill="#F4E9DC" />
    </g>
  );
}
function College() {
  return (
    <g style={T}>
      <rect width="800" height="500" fill="#FFFFFF" />
      <rect width="800" height="70" fill="#1F3A8A" />
      <text x="44" y="43" fontSize="18" fontWeight="600" fill="#fff">Lakeview College</text>
      {["Courses", "Admissions", "Campus", "Contact"].map((l, i) => <text key={l} x={500 + i * 72} y="42" fontSize="12" fill="#C9D5F5">{l}</text>)}
      <text x="44" y="170" fontSize="46" fontWeight="500" letterSpacing="-1.5" fill="#14213D">Learn. Grow.</text>
      <text x="44" y="224" fontSize="46" fontWeight="500" letterSpacing="-1.5" fill="#1F3A8A">Lead.</text>
      <text x="44" y="262" fontSize="14" fill="#5B6478">Find your course and apply in minutes.</text>
      <rect x="44" y="286" width="130" height="40" rx="20" fill="#1F3A8A" /><text x="109" y="311" fontSize="13" textAnchor="middle" fill="#fff">Apply now</text>
      <rect x="440" y="110" width="316" height="226" rx="14" fill="#DCE6FB" />
      <rect x="490" y="196" width="216" height="140" fill="#B8C9F2" /><polygon points="480,196 598,140 716,196" fill="#1F3A8A" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={508 + i * 48} y="226" width="26" height="62" fill="#fff" />)}
      {[["Courses", 44], ["Admissions", 292], ["Campus life", 540]].map(([l, x]) => (
        <g key={l as string}><rect x={x as number} y="372" width="216" height="90" rx="12" fill="#F3F6FD" stroke="#DCE6FB" /><circle cx={(x as number) + 34} cy="417" r="14" fill="#1F3A8A" /><text x={(x as number) + 62} y="422" fontSize="15" fontWeight="500" fill="#14213D">{l}</text></g>
      ))}
    </g>
  );
}

function Startup() {
  return (
    <g style={T}>
      <rect width="800" height="500" fill="#F4F7F4" />
      <rect width="170" height="500" fill="#0F2A1E" />
      <text x="30" y="52" fontSize="18" fontWeight="600" fill="#fff">Orbitlane</text>
      {["Today", "Customers", "Reports", "Team"].map((l, i) => <g key={l}>{i === 0 && <rect x="18" y="84" width="134" height="34" rx="10" fill="#1F4A36" />}<text x="34" y={106 + i * 42} fontSize="13" fill={i ? "#9DB8AA" : "#fff"}>{l}</text></g>)}
      <text x="210" y="70" fontSize="14" fill="#5E6E66">Good morning</text>
      <text x="210" y="112" fontSize="34" fontWeight="500" letterSpacing="-1" fill="#10231A">Three things need you today.</text>
      {[["Reply to new sign-ups", 0], ["Review the trial page", 1], ["Plan the next release", 2]].map(([l, i]) => <g key={l as string}><rect x={210 + (i as number) * 186} y="146" width="172" height="92" rx="14" fill={i ? "#fff" : "#17804E"} stroke="#DDE7E0" /><circle cx={232 + (i as number) * 186} cy="172" r="7" fill={i ? "#BFD8CA" : "#fff"} /><text x={226 + (i as number) * 186} y="216" fontSize="12.5" fontWeight="500" fill={i ? "#10231A" : "#fff"}>{l}</text></g>)}
      <rect x="210" y="262" width="544" height="200" rx="16" fill="#fff" stroke="#DDE7E0" />
      <text x="234" y="294" fontSize="13" fill="#5E6E66">Sample activity</text>
      <path d="M234 420 C 290 410 310 370 360 376 S 450 402 500 350 S 620 330 730 304 L730 440 L234 440 Z" fill="#DDF0E5" /><path d="M234 420 C 290 410 310 370 360 376 S 450 402 500 350 S 620 330 730 304" fill="none" stroke="#17804E" strokeWidth="3" strokeLinecap="round" /><circle cx="730" cy="304" r="6" fill="#17804E" />
    </g>
  );
}

const LABEL = { clothing: "Concept design: a clothing brand store", restaurant: "Concept design: a restaurant website", college: "Concept design: a college website", startup: "Concept design: a startup web application" } as const;

/** Vector mock-up of a concept design. Scales to any width without pixelation. */
export function ConceptPreview({ kind, className = "" }: { kind: Project["preview"]; className?: string }) {
  return (
    <svg role="img" aria-label={LABEL[kind]} viewBox="0 0 800 500" className={`block h-auto w-full ${className}`}>
      {kind === "clothing" ? <Clothing /> : kind === "restaurant" ? <Restaurant /> : kind === "college" ? <College /> : <Startup />}
    </svg>
  );
}
