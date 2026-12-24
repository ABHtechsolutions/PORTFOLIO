import { AUDIENCES } from "@/data/audiences";

/**
 * Runs before first paint. Restores the visitor's choice, reads /for/<type> links, opens the people screen
 * whenever the home page is loaded (other pages never wait for it), and turns on motion styles only when motion is allowed.
 * If the site script never arrives, the motion styles are removed again so nothing stays hidden.
 */
export const BOOT = `(function(){var d=document.documentElement,p=location.pathname,ids=${JSON.stringify(AUDIENCES.map((a) => a.id))},v=null;
try{v=localStorage.getItem("abh-audience")}catch(e){}
var m=p.match(/^\\/for\\/([a-z-]+)\\/?$/);
if(m&&ids.indexOf(m[1])>-1){v=m[1];try{localStorage.setItem("abh-audience",v)}catch(e){}}
if(ids.indexOf(v)>-1)d.dataset.audience=v;
if(p==="/"){d.dataset.gate="people";try{if(localStorage.getItem("abh-story-seen")==="1")d.dataset.again=""}catch(e){}}
if(!matchMedia("(prefers-reduced-motion: reduce)").matches){d.classList.add("motion-ok","first");try{if(sessionStorage.getItem("abh-hero-seen")!=="1")d.classList.add("hero-wait")}catch(e){}setTimeout(function(){if(!window.__abhMotion)d.classList.remove("motion-ok","hero-wait")},5000)}
setTimeout(function(){if(!window.__abhGate)delete d.dataset.gate},8000)})();`;
