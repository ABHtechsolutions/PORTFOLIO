import type { ReactNode } from "react";
import { box, cut, ring, scratch, stroke, torn } from "./rough";

/*
 * The same restaurant page four times. All sheets use the same places (720 x 560):
 * name and menu on top, headline and booking button on the left, one large dish on the right, three dishes below.
 */
const X = 60, BUTTON = { x: X, y: 262, w: 162, h: 46 }, DISH = { x: 372, y: 88, w: 288, h: 236 }, THREE = [0, 1, 2].map((i) => ({ x: X + i * 207, y: 360, w: 186, h: 104 }));
const PEN = "#2B2C36", PENCIL = "#55534F", CREAM = "#F6E8D2", BROWN = "#33211A", EMBER = "#C8502D", OLIVE = "#77824A", SAND = "#E3CBA4";
const hand = { fontFamily: "var(--font-script)" }, bold = { fontFamily: "var(--font-wide)", fontWeight: 900, letterSpacing: "-.03em" };

export const ALT = [
  "Idea: a torn notebook page for a restaurant website. Handwritten notes say slow food, warm room, one big dish and three plates. Book a table is circled.",
  "Concept: a pencil drawing of the restaurant page with the headline, one large picture, three dishes and a booking button. Some parts are crossed out and there are notes in the margin.",
  "Design: the same restaurant page in warm colours with words and pictures, and paper colour samples taped beside it.",
  "Launch: the same restaurant page, finished, on a laptop screen.",
] as const;

const Paper = ({ fill = "#FFFFFF" }: { fill?: string }) => <rect x="0" y="0" width="720" height="560" rx="2" fill={fill} />;

function Idea() {
  const edge = torn(0, 720, 14);
  return (
    <>
      <path d={`${edge}L720 560L0 560Z`} fill="#FFFDF6" />
      <g stroke="#CFD3D6" strokeWidth="1.3">{Array.from({ length: 14 }, (_, i) => <path key={i} d={`M0 ${76 + i * 34}H720`} />)}</g>
      <g fill={PEN} style={hand}>
        <text x="60" y="70" fontSize="30">restaurant</text>
        <text x="58" y="152" fontSize="58" transform="rotate(-1.5 58 152)">slow food,</text>
        <text x="64" y="212" fontSize="58" transform="rotate(-1 64 212)">warm room</text>
        <text x="76" y="296" fontSize="36" transform="rotate(-1.5 76 296)">book a table</text>
        <text x="424" y="190" fontSize="44" transform="rotate(2 424 190)">one big dish</text>
        <text x="74" y="430" fontSize="38" transform="rotate(-1 74 430)">3 plates,</text><text x="226" y="426" fontSize="38">no long menu</text>
      </g>
      <g fill="none" stroke={PEN} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d={stroke([426, 206], [628, 212], 12)} /><path d={`${stroke([330, 188], [404, 180], 21)}M390 170L405 180L393 192`} />
        <path d="M530 236C494 240 474 262 480 286C487 312 588 314 596 284C602 256 566 234 526 238M500 268C516 254 560 252 578 270" />
      </g>
    </>
  );
}

function Concept() {
  const { x, y, w, h } = DISH;
  return (
    <>
      <Paper fill="#FBFAF5" />
      <g fill="none" stroke={PENCIL} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" opacity=".88">
        <path d={box(28, 22, 664, 494, 3)} strokeWidth="1.3" opacity=".6" />
        <path d={box(x, y, w, h, 5) + stroke([x, y], [x + w, y + h], 61) + stroke([x + w, y], [x, y + h], 71)} />
        <path d={box(BUTTON.x, BUTTON.y, BUTTON.w, BUTTON.h, 9, 3)} />
        <path d={stroke([X, 216], [312, 217], 31) + stroke([X, 236], [262, 235], 38)} strokeWidth="2.4" />
        {THREE.map((t, i) => <path key={i} d={box(t.x, t.y, t.w, t.h, 12 + i) + stroke([t.x, t.y + t.h], [t.x + t.w, t.y], 90 + i * 9) + stroke([t.x, t.y + t.h + 20], [t.x + 104 - i * 14, t.y + t.h + 20], 120 + i * 7)} />)}
        <path d={box(240, 264, 104, 42, 21, 1)} opacity=".75" />
        <path d={scratch(240, 285, 106, 44, 4, 9)} strokeWidth="2.6" />
        <path d={scratch(516, 57, 62, 15, 8, 8)} strokeWidth="2.4" />
        <path d={scratch(X + 2, 96, 210, 20, 15, 13)} strokeWidth="2.4" />
        <path d="M640 346C634 340 630 334 628 328M620 336L628 327L637 333" /><path d="M250 330C236 330 214 326 204 316M206 328L203 315L216 318" />
      </g>
      <g fill={PENCIL} style={hand}>
        <text x={X} y="66" fontSize="28">restaurant</text><text x="372" y="64" fontSize="22">menu</text><text x="444" y="64" fontSize="22">visit</text><text x="518" y="64" fontSize="22">offers</text><text x="600" y="64" fontSize="22">find us</text>
        <text x={X} y="106" fontSize="30">welcome to our</text>
        <text x={X} y="150" fontSize="42">Slow food,</text><text x={X} y="192" fontSize="42">warm room.</text>
        <text x="82" y="294" fontSize="27">Book a table</text>
        <text x="256" y="338" fontSize="22">one button only</text><text x="556" y="352" fontSize="22" textAnchor="middle">bigger!</text>
        <text x="526" y="508" fontSize="22" transform="rotate(-2 526 508)">3 is enough</text>
      </g>
    </>
  );
}

/** The dishes, seen from above. Only flat shapes, so they read at any size. */
function Bowl() {
  return (
    <>
      <rect x="372" y="88" width="288" height="236" fill={BROWN} /><path d="M372 262L470 324H372ZM660 88V150L598 88Z" fill="#442D22" />
      <ellipse cx="520" cy="213" rx="100" ry="98" fill="#1F130E" opacity=".5" /><circle cx="516" cy="206" r="97" fill="#F3E3C8" /><circle cx="516" cy="206" r="82" fill="#D9BE94" /><circle cx="516" cy="206" r="77" fill={EMBER} />
      <path d="M464 190C480 160 532 154 556 176C576 196 562 236 530 244C500 250 484 232 492 214C500 198 526 200 528 214" fill="none" stroke="#F6E8D2" strokeWidth="7" strokeLinecap="round" />
      <g fill={OLIVE}><path d="M474 232q14-20 34-12q-12 20-34 12Z" /><path d="M548 158q22-2 26 18q-22 2-26-18Z" /><path d="M556 232q4-20 24-22q-2 22-24 22Z" /></g>
      <g fill="#F2C063"><circle cx="488" cy="170" r="8" /><circle cx="536" cy="262" r="7" /><circle cx="470" cy="208" r="6" /></g>
      <path d="M634 128C646 130 648 156 638 164L640 286C640 294 630 294 630 286L632 164C622 156 622 130 634 128Z" fill="#E9D9BC" />
    </>
  );
}
function Plates() {
  const names = ["Slow lentils", "Fire bread", "Roast squash"];
  return <>{THREE.map((t, i) => { const cx = t.x + t.w / 2, cy = t.y + t.h / 2; return (
    <g key={i}><rect x={t.x} y={t.y} width={t.w} height={t.h} fill={[OLIVE, "#D9A05B", "#8C4A30"][i]} /><circle cx={cx} cy={cy} r="43" fill="#FBF1DE" />
      {i === 0 ? <><circle cx={cx} cy={cy} r="31" fill="#B7793A" /><path d={`M${cx - 16} ${cy + 4}q14-22 34-8q-14 20-34 8Z`} fill={OLIVE} /></> : i === 1 ? <><ellipse cx={cx} cy={cy} rx="32" ry="24" fill="#C98842" transform={`rotate(-18 ${cx} ${cy})`} /><path d={`M${cx - 16} ${cy - 6}l10 16M${cx - 2} ${cy - 13}l10 18M${cx + 12} ${cy - 16}l7 14`} stroke="#8A5222" strokeWidth="4" strokeLinecap="round" /></> : <path d={`M${cx - 28} ${cy + 12}A30 30 0 0 1 ${cx + 26} ${cy - 14}L${cx + 14} ${cy - 5}A16 16 0 0 0 ${cx - 13} ${cy + 9}Z`} fill={EMBER} stroke="#E58A4E" strokeWidth="4" strokeLinejoin="round" />}
      <text x={t.x} y={t.y + t.h + 25} fontSize="17" fontWeight="700" fill={BROWN}>{names[i]}</text></g>); })}</>;
}
function Page() {
  return (
    <>
      <text x={X} y="65" fontSize="22" fill={BROWN} style={bold}>Restaurant</text><g fontSize="16" fontWeight="600" fill={BROWN}><text x="440" y="63">Menu</text><text x="512" y="63">Visit</text><text x="606" y="63">Find us</text></g>
      <g fontSize="46" fill={BROWN} style={bold}><text x={X - 2} y="134">Slow food,</text><text x={X - 2} y="180">warm room.</text></g>
      <g fontSize="16.5" fill="#5B4336"><text x={X} y="210">Cooked over a fire. Served</text><text x={X} y="230">without a hurry.</text></g>
      <Bowl /><Plates />
      <rect x={BUTTON.x} y={BUTTON.y} width={BUTTON.w} height={BUTTON.h} rx="4" fill={EMBER} /><text x={BUTTON.x + BUTTON.w / 2} y={BUTTON.y + 29} fontSize="18" fontWeight="800" textAnchor="middle" fill="#FFFFFF">Book a table</text>
    </>
  );
}
const TAPE = "#EFE3BE";
function Design() {
  return (
    <>
      <Paper /><path d={cut(22, 20, 676, 512, 4, 3)} fill={CREAM} />
      <Page />
      {[EMBER, BROWN, OLIVE, SAND].map((c, i) => { const x = 690 + (i % 2) * 7, y = 62 + i * 106, a = [4, -5, 3, -3][i]; return (
        <g key={c} transform={`rotate(${a} ${x + 32} ${y + 40})`}><path d={cut(x, y, 66, 82, i + 2, 4)} fill="#1A1408" opacity=".13" transform="translate(2 4)" /><path d={cut(x, y, 66, 82, i + 2, 4)} fill={c} /><path d={cut(x + 12, y - 11, 42, 21, i + 9, 2)} fill={TAPE} opacity=".9" /></g>); })}
    </>
  );
}
function Launch() {
  return (
    <>
      <path d="M66 18Q66 4 80 4H640Q654 4 654 18V478H66Z" fill="#26262A" />
      <svg x="80" y="18" width="560" height="446" viewBox="0 0 720 573" overflow="hidden"><rect width="720" height="573" fill={CREAM} /><Page /></svg>
      <path d="M6 478H714V488Q714 508 690 508H30Q6 508 6 488Z" fill="#C9C8C4" /><path d="M6 478H714V484H6Z" fill="#E4E3DF" /><path d="M304 478H416Q414 489 404 489H316Q306 489 304 478Z" fill="#AEADA8" />
    </>
  );
}

/** The booking button in its place on every sheet: the one idea that stays. On the laptop the page is a little smaller. */
const ROUND = [[52, 252, 218, 66], [44, 250, 194, 72], [42, 248, 198, 74], [112, 209, 156, 62]].map(([x, y, w, h]) => ring(x, y, w, h));
const DRAWN: (() => ReactNode)[] = [Idea, Concept, Design, Launch];

export function Sheet({ n, picture }: { n: number; picture: string | null }) {
  const Drawn = DRAWN[n];
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {picture ? <img src={picture} alt={ALT[n]} width={720} height={560} loading="lazy" decoding="async" draggable={false} className="sheet-art" /> : <svg viewBox="0 0 720 560" role="img" aria-label={ALT[n]} className="sheet-art"><Drawn /></svg>}
      <svg viewBox="0 0 720 560" aria-hidden className="sheet-mark"><path data-mark d={ROUND[n]} /></svg>
    </>
  );
}
