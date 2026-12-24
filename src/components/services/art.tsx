/** Flat drawings for the services cards, made for ABH. The parts marked `a-…` move a little when the card is pointed at. */
const INK = "#14170F", STONE = "#CBC5B7", GREY = "#7C786D", PAPER = "#FFFFFF", CORAL = "#FF5A4F", BLUE = "#2E6BFF", GREEN = "#2FB36B", MINT = "#8FDDA6", LILAC = "#B58CFF", ACC = "var(--accent)";
const svg = "h-full w-full overflow-visible";
const Star = ({ x, y, s = 1, c = ACC }: { x: number; y: number; s?: number; c?: string }) => <path d="M0-20C3-5 5-3 20 0 5 3 3 5 0 20-3 5-5 3-20 0-5-3-3-5 0-20Z" transform={`translate(${x} ${y}) scale(${s})`} fill={c} />;

/** A shop that lives inside a browser window and steps out on long legs. */
export const ShopArt = () => (
  <svg viewBox="0 0 420 380" className={svg} aria-hidden>
    <ellipse cx="222" cy="358" rx="112" ry="11" fill={INK} />
    <g className="a-step"><path d="M178 262C172 300 150 316 158 344" stroke={BLUE} strokeWidth="26" fill="none" strokeLinecap="round" /><path d="M136 334h40c7 0 9 7 8 20h-74c-3-13 12-18 26-20Z" fill={INK} /></g>
    <g className="a-step2"><path d="M262 256C290 290 276 312 292 340" stroke={BLUE} strokeWidth="26" fill="none" strokeLinecap="round" /><path d="M276 332h40c14 2 28 8 26 22h-74c-1-13 1-22 8-22Z" fill={INK} /></g>
    <g className="a-float"><g transform="rotate(-7 220 150)">
      <rect x="82" y="34" width="276" height="236" rx="18" fill={INK} /><rect x="74" y="24" width="276" height="236" rx="18" fill={STONE} /><path d="M74 58V42a18 18 0 0 1 18-18h240a18 18 0 0 1 18 18v16Z" fill={GREY} /><circle cx="95" cy="41" r="5" fill={CORAL} /><circle cx="112" cy="41" r="5" fill={PAPER} /><circle cx="129" cy="41" r="5" fill={MINT} />
      <rect x="104" y="118" width="216" height="142" fill={PAPER} /><rect x="122" y="156" width="92" height="66" rx="4" fill={MINT} /><path d="M122 206l28-26 22 18 18-14 24 22v16h-92Z" fill={GREEN} /><rect x="236" y="150" width="62" height="110" rx="6" fill={INK} /><circle cx="286" cy="208" r="5" fill={ACC} />
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${92 + i * 40} 84h40v40a20 20 0 0 1-40 0Z`} fill={i % 2 ? PAPER : CORAL} />)}<rect x="88" y="72" width="248" height="16" rx="8" fill={INK} />
    </g></g>
    <g className="a-spin"><Star x={52} y={96} s={1.2} /><Star x={384} y={76} s={0.8} /><Star x={376} y={250} s={1.1} c={INK} /></g>
  </svg>
);
/** Things jump out of a shopping bag. */
export const BagArt = () => (
  <svg viewBox="0 0 260 220" className={svg} aria-hidden>
    <ellipse cx="130" cy="208" rx="70" ry="7" fill={INK} />
    <g className="a-float"><path d="M52 34l22-12c6 9 20 9 26 0l22 12 10 26-17 7-5-10v42H64V57l-5 10-17-7Z" fill={GREEN} transform="rotate(-14 90 60)" /></g>
    <g className="a-float2"><path d="M150 74c4-22 18-38 34-44l14 30 38 16c8 4 8 14 6 20h-88c-5-6-6-14-4-22Z" fill={BLUE} transform="rotate(16 190 60)" /><path d="M148 92h94v10h-92Z" fill={INK} transform="rotate(16 190 60)" /></g>
    <path d="M70 98h120l12 106H58Z" fill={CORAL} /><path d="M190 98l12 106h-26l-6-106Z" fill={INK} /><path d="M98 112V96c0-40 58-40 58 0v16" stroke={INK} strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M98 150c10 16 46 16 58 0" stroke={PAPER} strokeWidth="8" fill="none" strokeLinecap="round" />
    <g className="a-spin"><Star x={232} y={140} s={0.9} /><Star x={30} y={128} s={0.7} c={INK} /></g>
  </svg>
);
/** A calendar that ticks its own boxes. */
export const AppArt = () => (
  <svg viewBox="0 0 260 220" className={svg} aria-hidden>
    <ellipse cx="128" cy="208" rx="82" ry="7" fill={INK} />
    <g className="a-float"><g transform="rotate(5 130 110)"><rect x="52" y="34" width="164" height="156" rx="16" fill={INK} /><rect x="44" y="26" width="164" height="156" rx="16" fill={PAPER} /><path d="M44 62V42a16 16 0 0 1 16-16h132a16 16 0 0 1 16 16v20Z" fill={LILAC} />{[78, 172].map((x) => <rect key={x} x={x} y="14" width="10" height="26" rx="5" fill={INK} />)}
      {Array.from({ length: 12 }, (_, i) => { const x = 60 + (i % 4) * 36, y = 76 + Math.floor(i / 4) * 34, on = [1, 4, 6, 10].includes(i); return <g key={i}><rect x={x} y={y} width="26" height="24" rx="6" fill={on ? (i === 6 ? ACC : INK) : "#E4DFD3"} />{on && <path d={`M${x + 7} ${y + 12}l5 5 8-9`} stroke={PAPER} strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />}</g>; })}</g></g>
    <g className="a-float2"><path d="M178 112l60 24-26 9-10 26Z" fill={INK} stroke={PAPER} strokeWidth="5" strokeLinejoin="round" /></g><g className="a-spin"><Star x={24} y={60} s={0.9} /><Star x={236} y={48} s={0.7} c={CORAL} /></g>
  </svg>
);
/** One page on three screens, balanced on a ball. */
export const ScreensArt = () => (
  <svg viewBox="0 0 420 330" className={svg} aria-hidden>
    <ellipse cx="214" cy="316" rx="92" ry="9" fill={INK} /><g><circle cx="214" cy="268" r="44" fill={CORAL} /><path d="M176 246c24 18 54 18 76 0M176 292c24-18 54-18 76 0" stroke={INK} strokeWidth="6" fill="none" /></g>
    <g className="a-tilt"><rect x="70" y="208" width="288" height="16" rx="8" fill={INK} /><rect x="96" y="68" width="236" height="142" rx="12" fill={INK} /><rect x="106" y="78" width="216" height="122" rx="5" fill={PAPER} /><rect x="106" y="78" width="216" height="22" fill={ACC} /><rect x="120" y="116" width="86" height="12" rx="6" fill={INK} /><rect x="120" y="136" width="66" height="7" rx="3.5" fill={STONE} /><rect x="120" y="150" width="74" height="7" rx="3.5" fill={STONE} /><path d="M222 186v-64h86v64Z" fill={MINT} /><path d="M222 186l26-34 18 20 14-12 28 26Z" fill={GREEN} /></g>
    <g className="a-float"><g transform="rotate(-9 82 140)"><rect x="34" y="66" width="98" height="132" rx="12" fill={GREY} /><rect x="42" y="76" width="82" height="112" rx="4" fill={PAPER} /><rect x="42" y="76" width="82" height="16" fill={ACC} /><rect x="50" y="102" width="50" height="9" rx="4.5" fill={INK} /><path d="M50 178v-54h66v54Z" fill={MINT} /><path d="M50 178l20-26 14 14 10-8 22 20Z" fill={GREEN} /></g></g>
    <g className="a-float2"><g transform="rotate(10 344 150)"><rect x="312" y="84" width="66" height="122" rx="14" fill={BLUE} /><rect x="319" y="96" width="52" height="98" rx="4" fill={PAPER} /><rect x="319" y="96" width="52" height="13" fill={ACC} /><rect x="325" y="117" width="34" height="7" rx="3.5" fill={INK} /><path d="M325 172v-40h40v40Z" fill={MINT} /><path d="M325 172l12-16 9 9 6-5 13 12Z" fill={GREEN} /><rect x="325" y="178" width="22" height="8" rx="4" fill={CORAL} /></g></g>
    <g className="a-spin"><Star x={220} y={36} s={1.1} /><Star x={394} y={52} s={0.7} c={INK} /><Star x={26} y={36} s={0.8} c={LILAC} /></g>
  </svg>
);
/** The key to a finished website is handed over. */
export const KeyArt = () => (
  <svg viewBox="0 0 420 340" className={svg} aria-hidden>
    <ellipse cx="238" cy="326" rx="118" ry="9" fill={INK} />
    <g className="a-swing"><g transform="rotate(24 214 120)"><circle cx="214" cy="190" r="50" fill={ACC} /><circle cx="214" cy="180" r="17" fill="var(--card-bg)" /><rect x="203" y="232" width="22" height="82" rx="6" fill={ACC} /><path d="M225 264h22v14h-22ZM225 288h16v14h-16Z" fill={ACC} /><path d="M252 158a50 50 0 0 1 0 64" stroke={INK} strokeWidth="6" fill="none" strokeLinecap="round" /></g></g>
    <path d="M420 70h-72c-26 0-46 8-66 24l-52 40c-12 10-6 28 8 28h30l70 2c18 34 48 52 82 52Z" fill={STONE} /><path d="M230 134c-20 4-34 18-34 34 0 12 14 16 24 8l30-20" fill={STONE} /><path d="M268 162l34-22M288 164l30-14" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" /><path d="M366 54h54v178h-54c-9 0-14-6-14-14V68c0-8 5-14 14-14Z" fill={LILAC} /><path d="M352 200v18c0 8 5 14 14 14h54v-32Z" fill={INK} />
    <g className="a-float"><g transform="rotate(-8 92 116)"><rect x="38" y="66" width="124" height="96" rx="10" fill={INK} /><rect x="32" y="58" width="124" height="96" rx="10" fill={PAPER} /><path d="M32 78V68a10 10 0 0 1 10-10h104a10 10 0 0 1 10 10v10Z" fill={CORAL} /><path d="M66 116l18 18 36-38" stroke={GREEN} strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g></g>
    <g className="a-spin"><Star x={196} y={46} s={1.2} /><Star x={56} y={224} s={0.9} c={INK} /><Star x={130} y={206} s={0.7} c={CORAL} /></g>
  </svg>
);
/** A big bulb that looks over the edge of the last card. */
export const IdeaArt = () => (
  <svg viewBox="0 0 240 240" className={svg} aria-hidden><g className="a-tilt"><path d="M132 26c52 0 88 38 88 84 0 34-18 52-34 70-8 10-12 18-12 30H92c0-12-4-20-12-30-16-18-34-36-34-70 0-46 36-84 86-84Z" fill={ACC} /><path d="M108 210l-10-84 20 18 16-22 16 22 20-18-10 84" stroke={INK} strokeWidth="8" fill="none" strokeLinejoin="round" strokeLinecap="round" /><rect x="88" y="206" width="92" height="40" rx="10" fill={INK} /></g></svg>
);
