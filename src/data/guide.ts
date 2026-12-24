import type { AudienceId } from "./audiences";

/** One entry per signature move (what the guide does after 10 quiet seconds). */
export type Signature = "parcel-cart" | "serve-button" | "portal-card" | "rocket-ride" | "checkup" | "chalk-line" | "heavy-heading" | "trim-line" | "drape-colour" | "unlock-card" | "paper-plane" | "snap-frame" | "balloon-release" | "gear-fit" | "type-card" | "resize-card" | "link-screens" | "raise-charts" | "gift-surprise";

/** What a guide says and what it points at. Every line must stay under 10 words (checked by a unit test). */
export type GuideConfig = {
  id: AudienceId;
  service: string; // slug it points at
  project: string; // slug it holds up
  signature: Signature;
  greet: { home: string; about: string; services: string; service: string; work: string; project: string; process: string; contact: string };
  zones: { idea: string; services: string; work: string; process: string; why: string; contact: string };
  form: { watch: string; phone: string; valid: string; error: string; sent: string };
  tips: string[];
};

type Lines = { greet: Omit<GuideConfig["greet"], "process">; zones: Omit<GuideConfig["zones"], "idea" | "process">; valid: string; sent: string; tips: string[] };
/** Lines about scrolling and the form are the same for everyone; the rest is personal. */
const guide = (id: AudienceId, service: string, project: string, signature: Signature, l: Lines): GuideConfig => ({
  id, service, project, signature, tips: l.tips,
  greet: { ...l.greet, process: "Walk with me. It's seven steps." },
  zones: { ...l.zones, idea: "Keep scrolling. Watch the idea grow.", process: "I'll walk through the steps with you." },
  form: { watch: "I'm watching. Take your time.", phone: "I'm not looking!", valid: l.valid, error: "Hmm. This one needs another look.", sent: l.sent },
});

export const GUIDES: Record<AudienceId, GuideConfig> = {
  "shop-owner": guide("shop-owner", "online-stores", "clothing-brand", "parcel-cart", {
    greet: { home: "Hi! I'll show you around.", about: "Meet the people behind the ideas.", services: "Let's find the right service for you.", service: "Here is what you get.", work: "Look, there is a shop here.", project: "Here is the idea behind it.", contact: "Tell us what you sell." },
    zones: { services: "Online stores. That one is for you.", work: "This store was built around one idea.", why: "Your shop is not a template.", contact: "Ready? This button starts it." },
    valid: "Perfect.", sent: "Sent! We will call you soon.",
    tips: ["Show your best product first.", "Good photos sell more than long text.", "Most shoppers will visit on a phone.", "Make the buy button easy to find."],
  }),
  "restaurant": guide("restaurant", "business-websites", "restaurant", "serve-button", {
    greet: { home: "Welcome! Let me show you around.", about: "Meet the people in the kitchen.", services: "Let's see what's on the menu.", service: "Fresh today. Here is what's included.", work: "Something smells good here.", project: "Slow food, warm room. That's the idea.", contact: "Tell us about your food." },
    zones: { services: "Business websites. That's your table.", work: "This one takes table bookings.", why: "Nobody loves reheated ideas.", contact: "Ready to order? Press this." },
    valid: "Well done.", sent: "Order received! We will call you.",
    tips: ["Put your menu one tap away.", "One great dish photo beats ten.", "Show opening hours at the top.", "Let guests book without calling."],
  }),
  "college": guide("college", "web-applications", "college", "portal-card", {
    greet: { home: "Hey! Want a quick tour?", about: "Who is behind this? Let's see.", services: "Let's pick the right subject.", service: "Here is the full syllabus.", work: "Our kind of project is here.", project: "Three clear paths. Easy to follow.", contact: "Tell us what students need." },
    zones: { services: "Web applications. Portals live here.", work: "One portal for the whole college.", why: "Copying doesn't get you marks.", contact: "Got questions? Start here." },
    valid: "Full marks.", sent: "Submitted! We will call you soon.",
    tips: ["Put admission dates where everyone looks.", "Parents read the site too.", "One login is better than five.", "Let the form save its progress."],
  }),
  "startup": guide("startup", "web-applications", "startup", "rocket-ride", {
    greet: { home: "Hi! Let's explore this together.", about: "Every team starts somewhere.", services: "Let's find your first version.", service: "This is what you get.", work: "Look for the dashboard. It's ours.", project: "One question, one screen. I like it.", contact: "Tell us the problem you solve." },
    zones: { services: "Web applications. Build your first version.", work: "This one answers a single question.", why: "Nobody remembers the second copy.", contact: "Ready to launch? Press this." },
    valid: "Nice.", sent: "We have lift-off! Talk soon.",
    tips: ["Say what you do in one line.", "Launch small, then listen.", "Show the product, not the promise.", "Ask for one action per page."],
  }),
  "doctor": guide("doctor", "web-applications", "restaurant", "checkup", {
    greet: { home: "Hello! Let's do a quick check-up.", about: "Meet the team. They listen well.", services: "Let's find the right treatment.", service: "Here is what's included.", work: "See how booking works here.", project: "One clear button to book. Healthy.", contact: "Tell us how patients reach you." },
    zones: { services: "Web applications. Booking systems live here.", work: "This one takes bookings online.", why: "Every patient is different. So are you.", contact: "Need a consultation? Start here." },
    valid: "Healthy answer.", sent: "All good! We will call you.",
    tips: ["Put the booking button on every page.", "Show your clinic hours first.", "Write for patients, not for doctors.", "A map saves many phone calls."],
  }),
  "teacher": guide("teacher", "web-applications", "college", "chalk-line", {
    greet: { home: "Good day! Today's lesson starts here.", about: "Let's meet the authors.", services: "Choose your subject.", service: "Read this part carefully.", work: "Look at the examples.", project: "A clear idea, well explained.", contact: "Tell us what you teach." },
    zones: { services: "Web applications. Good for courses.", work: "Students find courses fast here.", why: "Copying is not learning.", contact: "Any questions? Ask here." },
    valid: "Correct.", sent: "Received! We will call you soon.",
    tips: ["Start with what students will learn.", "A short preview lesson sells well.", "Keep one topic on one page.", "Show the timetable clearly."],
  }),
  "trainer": guide("trainer", "business-websites", "startup", "heavy-heading", {
    greet: { home: "Hi! Let's warm up.", about: "Meet your team mates.", services: "Pick your workout.", service: "This is the full plan.", work: "Watch these strong examples.", project: "Sign-up in one step. Strong.", contact: "Tell us about your gym." },
    zones: { services: "Business websites. Start with this one.", work: "New members join in one step.", why: "No two bodies need one plan.", contact: "Ready to start? Press this." },
    valid: "Strong.", sent: "Great work! We will call you.",
    tips: ["Offer a free first class.", "Show class times on the first screen.", "Real members beat stock photos.", "Make joining a one-minute job."],
  }),
  "salon": guide("salon", "web-applications", "restaurant", "trim-line", {
    greet: { home: "Hi! Come in, take a seat.", about: "Meet the people with steady hands.", services: "What are we doing today?", service: "Here is the full treatment.", work: "Look at these styles.", project: "One idea, neatly cut.", contact: "Tell us about your salon." },
    zones: { services: "Web applications. Online booking lives here.", work: "Booking takes one tap here.", why: "A copied style never fits.", contact: "Want an appointment? Press this." },
    valid: "Beautiful.", sent: "You're booked in! We will call.",
    tips: ["Show prices. People look for them.", "Let clients book at night.", "Before and after photos work well.", "Keep the booking form short."],
  }),
  "fashion": guide("fashion", "online-stores", "clothing-brand", "drape-colour", {
    greet: { home: "Hello! Let me show the collection.", about: "Meet the makers.", services: "Let's find your fit.", service: "Every detail is listed here.", work: "This one was made for us.", project: "Simple lines, made to last. Lovely.", contact: "Tell us about your designs." },
    zones: { services: "Online stores. A perfect fit.", work: "The clothes do the talking here.", why: "Your label is not a copy.", contact: "Ready for a fitting? Press this." },
    valid: "Elegant.", sent: "It's on its way! Talk soon.",
    tips: ["Let one outfit fill the screen.", "Use fewer colours on the page.", "Show how the cloth moves.", "Tell the story behind each piece."],
  }),
  "real-estate": guide("real-estate", "business-websites", "clothing-brand", "unlock-card", {
    greet: { home: "Welcome! Let me give a tour.", about: "Meet the neighbours.", services: "Let's find the right place.", service: "Here is every room.", work: "Large pictures, few words. Notice that.", project: "Space sells. Look around.", contact: "Tell us what you sell." },
    zones: { services: "Business websites. A good address.", work: "Big pictures work for property too.", why: "Every home has its own door.", contact: "Like it? The key is here." },
    valid: "Good.", sent: "Deal! We will call you soon.",
    tips: ["Put the price near the photo.", "Buyers check the map first.", "Large photos bring more calls.", "Let buyers filter by budget."],
  }),
  "travel": guide("travel", "business-websites", "restaurant", "paper-plane", {
    greet: { home: "Hello traveller! Follow me.", about: "Meet your tour guides.", services: "Where shall we go?", service: "Here is the full itinerary.", work: "Nice stops along this road.", project: "You can almost feel the place.", contact: "Tell us which trips you plan." },
    zones: { services: "Business websites. Our first stop.", work: "This one takes bookings online.", why: "No two journeys are the same.", contact: "Ready to depart? Press this." },
    valid: "Smooth.", sent: "Message is flying! We will call.",
    tips: ["Sell the place before the price.", "Show what each trip includes.", "Let people ask on their phone.", "Keep dates easy to compare."],
  }),
  "photographer": guide("photographer", "business-websites", "clothing-brand", "snap-frame", {
    greet: { home: "Hi! Watch the light here.", about: "Let's see who is in frame.", services: "Let's find your best angle.", service: "Look closely. It's all here.", work: "These are worth a photo.", project: "Quiet pages, strong pictures.", contact: "Tell us what you photograph." },
    zones: { services: "Business websites. A frame for your work.", work: "Pictures lead, words follow.", why: "Nobody sees the world like you.", contact: "Say hello. Press this." },
    valid: "Sharp.", sent: "Got it! We will call you.",
    tips: ["Show ten great photos, not fifty.", "Give every picture some space.", "Put your best photo first.", "Add one clear contact button."],
  }),
  "events": guide("events", "web-applications", "college", "balloon-release", {
    greet: { home: "Hello! So glad you came.", about: "Meet the hosts.", services: "Let's plan this together.", service: "Here is the full programme.", work: "These would look great on stage.", project: "Forms that people actually finish.", contact: "Tell us about your event." },
    zones: { services: "Web applications. Registration forms live here.", work: "The form saves progress here.", why: "Every guest remembers something different.", contact: "Save your seat. Press this." },
    valid: "Lovely.", sent: "You're on the list! Talk soon.",
    tips: ["Put the date in large letters.", "Ask guests only what you need.", "Send a reminder before the day.", "Show the venue on a map."],
  }),
  "manufacturer": guide("manufacturer", "online-stores", "clothing-brand", "gear-fit", {
    greet: { home: "Hello! Let me show the works.", about: "Meet the people on the floor.", services: "Let's find the right part.", service: "The full specification is here.", work: "Let's inspect these.", project: "Every part has a purpose.", contact: "Tell us what you make." },
    zones: { services: "Online stores. Product pages live here.", work: "Every product gets its own page.", why: "Good products aren't stamped from templates.", contact: "Start the machine. Press this." },
    valid: "Precise.", sent: "In production! We will call you.",
    tips: ["Let buyers search by size.", "Add drawings buyers can download.", "Show the factory. It builds trust.", "Make asking for a quote easy."],
  }),
  "developer": guide("developer", "web-applications", "startup", "type-card", {
    greet: { home: "Hey. Let me show the build.", about: "Meet the contributors.", services: "Let's pick a module.", service: "Read the docs here.", work: "This one is worth a look.", project: "Clean structure. I approve.", contact: "Tell us what you're building." },
    zones: { services: "Web applications. My favourite.", work: "Simple outside, solid inside.", why: "Copy and paste has limits.", contact: "Start a new project here." },
    valid: "Valid input.", sent: "Sent. Status: we will call.",
    tips: ["Fast pages keep more visitors.", "Fewer scripts, fewer problems.", "Test on a slow phone.", "Good names save hours."],
  }),
  "ui-designer": guide("ui-designer", "business-websites", "startup", "resize-card", {
    greet: { home: "Hi! Mind the spacing.", about: "Meet the design partners.", services: "Let's find the right layout.", service: "Every detail has its place.", work: "Look at these layouts.", project: "One number, one action. Clear.", contact: "Tell us about your design." },
    zones: { services: "Business websites. Start from an idea.", work: "Calm colours, clear next step.", why: "Templates are someone else's idea.", contact: "Like the layout? Press this." },
    valid: "Aligned.", sent: "Beautiful. We will call you.",
    tips: ["White space is not wasted space.", "Pick one accent colour.", "Design the phone screen first.", "Make the main button obvious."],
  }),
  "it-company": guide("it-company", "business-websites", "startup", "link-screens", {
    greet: { home: "Hello! Let me connect the dots.", about: "Meet the people on the network.", services: "Let's scope this together.", service: "Here is the full scope.", work: "Compare these with your site.", project: "Clear enough for any client.", contact: "Tell us what you do best." },
    zones: { services: "Business websites. Your public front door.", work: "Clients understand this in a minute.", why: "Clients compare. Copies all look alike.", contact: "Let's connect. Press this." },
    valid: "Verified.", sent: "Connected! We will call you soon.",
    tips: ["Lead with results, not tools.", "Name the industries you serve.", "Show the team behind the work.", "Say what happens after contact."],
  }),
  "data": guide("data", "web-applications", "startup", "raise-charts", {
    greet: { home: "Hi! Let's look at the facts.", about: "Meet the team, by name.", services: "Let's sort these options.", service: "Here is the breakdown.", work: "One of these is a dashboard.", project: "One number first. Good choice.", contact: "Tell us which numbers matter." },
    zones: { services: "Web applications. Dashboards live here.", work: "One screen, one clear answer.", why: "The average site is forgettable.", contact: "Next step: press this." },
    valid: "Confirmed.", sent: "Recorded. We will call you.",
    tips: ["Start with one question.", "Round the numbers people read.", "Label charts in plain words.", "Remove charts nobody uses."],
  }),
  "other": guide("other", "business-websites", "startup", "gift-surprise", {
    greet: { home: "Hi! Expect a surprise or two.", about: "Meet people who like odd questions.", services: "Something here will suit you.", service: "Here is what's in the box.", work: "Every one started differently.", project: "It began with one idea.", contact: "Tell us what makes you different." },
    zones: { services: "Business websites. A good first step.", work: "This one began as a question.", why: "Different is a good start.", contact: "Curious? Press this." },
    valid: "Wonderful.", sent: "Surprise! We will call you soon.",
    tips: ["Say what makes you different first.", "Your story can be short.", "Strange ideas often work best.", "Ask us anything. Really."],
  }),
};
export const getGuide = (id?: string | null) => (id ? GUIDES[id as AudienceId] ?? null : null);
