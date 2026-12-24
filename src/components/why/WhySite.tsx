"use client";
import { Check } from "@/components/site/Button";
import { getCharacter } from "@/components/characters/config";
import { whatsapp } from "@/data/site";
import { WHY } from "@/data/why";
import type { AudienceId } from "@/data/audiences";
import { useAudience } from "@/lib/audience";
import { chooseAgain } from "@/lib/stage";

/** The one section whose words follow the chosen character: the problem, how a website helps, and what ABH builds. */
export function WhySite({ initial }: { initial?: AudienceId }) {
  const who = useAudience(initial), id: AudienceId = who?.id ?? "other", w = WHY[id];
  return (
    <section id="why-website" data-guide="why" className="why" aria-labelledby="why-title">
      <div className="why-in">
        <h2 id="why-title" className="big">Why {w.who} {/s$/.test(w.who) && !/ss$/.test(w.who) ? "need" : "needs"} a website.</h2>
        <div className="why-cards">
          <article className="why-card why-dark" data-reveal><h3>The problem</h3><p className="why-problem">{w.problem}</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- small ready-made picture with its own size */}
            <img src={getCharacter(id).still} alt="" width={447} height={640} loading="lazy" decoding="async" /></article>
          <article className="why-card" data-reveal><h3>How a website helps</h3><ul>{w.helps.map((x) => <li key={x}><Check />{x}</li>)}</ul></article>
          <article className="why-card why-tint" data-reveal><h3>What ABH builds for you</h3><ul>{w.build.map((x) => <li key={x}><Check />{x}</li>)}</ul></article>
        </div>
        <div className="why-go" data-reveal><a href={whatsapp(w.ask)} target="_blank" rel="noopener noreferrer" data-magnetic>Contact ABH</a><p>Opens WhatsApp with a message you can change.</p><button type="button" className="tap" onClick={chooseAgain}>{who ? `Not ${/^[aeiou]/i.test(who.label) ? "an" : "a"} ${id === "other" ? "different business" : who.label.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}?` : "Tell us who you are"}</button></div>
      </div>
    </section>
  );
}
