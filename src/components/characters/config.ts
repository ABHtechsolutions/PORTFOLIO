import type { AudienceId } from "@/data/audiences";
import type { Pose } from "./rig";

/** Everything that makes a character unique lives here. The body, joints and motion are shared. */
export type StoryStep = { key: "idea" | "concept" | "design" | "launch"; title: string; caption: string };
export type HairStyle = "bun" | "short" | "curls" | "bob" | "long" | "wavy" | "crop" | "quiff" | "ponytail" | "buns" | "afro";
export type ScreenKind = "store" | "menu" | "portal" | "dashboard" | "booking" | "course" | "club" | "lookbook" | "listing" | "trip" | "gallery" | "event" | "catalogue" | "code" | "design" | "network" | "charts" | "surprise";
export type Extra = "glasses" | "moustache" | "chefHat" | "beard" | "headband" | "flower" | "beret" | "sunHat" | "headset" | "hardHat" | "headphones" | "cap";
export type Wear = "stethoscope" | "bowtie" | "whistle" | "tape" | "tie" | "scarf" | "strap" | "bands" | "stripes" | "badge";
export type CharacterConfig = {
  id: AudienceId; label: string; accent: string; accentDark: string;
  skin: string; blush: string; hair: { style: HairStyle; color: string };
  shirt: string; trousers: string; shoes: string; sole: string;
  sleeves: "rolled" | "long"; outfit: "apron" | "chef" | "backpack" | "hoodie" | "coat" | "cardigan" | "jacket" | "blazer" | "vest" | "tee";
  jacket?: string; wear?: Wear[]; // colour of the open jacket, and what is worn on top
  prop: "parcel" | "plate" | "laptop" | "phone" | "marker" | "clipboard" | "book" | "dumbbell" | "scissors" | "fabric" | "key" | "suitcase" | "camera" | "balloons" | "gear" | "keyboard" | "pen" | "tablet" | "bars" | "gift"; screen: ScreenKind;
  extras?: Extra[];
  /** Differences from the shared resting pose. */
  rest?: Partial<Pose>; toss?: boolean;
  still: string; story: StoryStep[];
};

export const CLOSING_LINE = "We don't start with templates. We start with your idea.";

const story = (idea: string, concept: string, design: string, launch: string): StoryStep[] => [
  { key: "idea", title: "Idea", caption: idea }, { key: "concept", title: "Concept", caption: concept },
  { key: "design", title: "Design", caption: design }, { key: "launch", title: "Launch", caption: launch },
];

export const CHARACTERS: CharacterConfig[] = [
  {
    id: "shop-owner", label: "Shop owner", accent: "#F26A1B", accentDark: "#C24E0C",
    skin: "#F0BC98", blush: "#F08A6C", hair: { style: "bun", color: "#4A2C20" },
    shirt: "#FFF8EC", trousers: "#3A4258", shoes: "#FFF8EC", sole: "#F26A1B", sleeves: "rolled",
    outfit: "apron", prop: "parcel", screen: "store", toss: true, still: "/characters/shop-owner.webp?v=4",
    story: story("It starts with what makes your shop different.", "We sketch the store around that one idea.", "Colour, products and content fill the sketch.", "Your online store is open."),
  },
  {
    id: "restaurant", label: "Restaurant owner", accent: "#D93A2B", accentDark: "#A82519",
    skin: "#D99A70", blush: "#D9694F", hair: { style: "short", color: "#2B2220" },
    shirt: "#FFFDF8", trousers: "#3B3A40", shoes: "#3B3A40", sole: "#D93A2B", sleeves: "long",
    outfit: "chef", prop: "plate", screen: "menu", extras: ["moustache", "chefHat"], still: "/characters/restaurant.webp?v=4",
    rest: { armLx: -0.6, armRx: -0.6 },
    story: story("It starts with how your food makes people feel.", "We sketch the menu and the booking path.", "Colour, dishes and words fill the sketch.", "Guests can book a table."),
  },
  {
    id: "college", label: "College student", accent: "#2F55E8", accentDark: "#1F3DB4",
    skin: "#A86F4C", blush: "#C0593F", hair: { style: "curls", color: "#241A18" },
    shirt: "#FFD98A", trousers: "#4A5B8C", shoes: "#FFFFFF", sole: "#2F55E8", sleeves: "long",
    outfit: "backpack", prop: "laptop", screen: "portal", still: "/characters/college.webp?v=4",
    story: story("It starts with what students need to find.", "We sketch the portal around those paths.", "Courses, dates and colour fill the sketch.", "The student portal is live."),
  },
  {
    id: "startup", label: "Startup founder", accent: "#17804E", accentDark: "#0E5C37",
    skin: "#F6CBAE", blush: "#F0917A", hair: { style: "bob", color: "#7A3E22" },
    shirt: "#22935C", trousers: "#33363D", shoes: "#FFFFFF", sole: "#17804E", sleeves: "long",
    outfit: "hoodie", prop: "phone", screen: "dashboard", extras: ["glasses"], still: "/characters/startup.webp?v=4",
    rest: { armRx: 0.05, armRz: -0.22, elbRx: -0.25, propX: 0.27, propY: 0.1, propZ: 0.0, propSpin: -0.15, armLx: -0.6, elbLx: -1.1 },
    story: story("It starts with the problem you want to solve.", "We sketch the app around that one job.", "Data, colour and content fill the sketch.", "Your web app is ready for users."),
  },
  {
    id: "doctor", label: "Doctor", accent: "#0E8C8C", accentDark: "#0A6464",
    skin: "#C98B62", blush: "#C9694F", hair: { style: "long", color: "#2A1C1A" },
    shirt: "#1BA3A0", trousers: "#2F5F66", shoes: "#FFFFFF", sole: "#0E8C8C", sleeves: "long",
    outfit: "coat", prop: "clipboard", screen: "booking", still: "/characters/doctor.webp?v=4", jacket: "#FFFFFF", wear: ["stethoscope"],
    story: story("It starts with what a patient needs first.", "We sketch the shortest path to a doctor.", "Times, faces and calm colour fill the sketch.", "Patients can book a visit."),
  },
  {
    id: "teacher", label: "Teacher", accent: "#B7791F", accentDark: "#855611",
    skin: "#EDBB96", blush: "#E58A6C", hair: { style: "crop", color: "#9A948D" },
    shirt: "#FFF8EC", trousers: "#5B4636", shoes: "#6B4A32", sole: "#B7791F", sleeves: "long",
    outfit: "cardigan", prop: "book", screen: "course", still: "/characters/teacher.webp?v=4", jacket: "#C98A2B", wear: ["bowtie"], extras: ["glasses", "moustache"],
    story: story("It starts with what a student should learn.", "We sketch the path from lesson to lesson.", "Videos, notes and colour fill the sketch.", "Your courses are online."),
  },
  {
    id: "trainer", label: "Fitness trainer", accent: "#6FAE1B", accentDark: "#4E7D10",
    skin: "#8F5B3C", blush: "#A8503A", hair: { style: "ponytail", color: "#1D1716" },
    shirt: "#FFFFFF", trousers: "#2B2F38", shoes: "#FFFFFF", sole: "#6FAE1B", sleeves: "rolled",
    outfit: "jacket", prop: "dumbbell", screen: "club", still: "/characters/trainer.webp?v=4", jacket: "#7DBB2A", wear: ["whistle"], extras: ["headband"],
    story: story("It starts with why people come to train.", "We sketch the way to a first class.", "Classes, plans and energy fill the sketch.", "New members can join."),
  },
  {
    id: "salon", label: "Salon owner", accent: "#C04384", accentDark: "#96326A",
    skin: "#F6CBAE", blush: "#F0869A", hair: { style: "wavy", color: "#8E3350" },
    shirt: "#3A3440", trousers: "#3A3440", shoes: "#FFFFFF", sole: "#C04384", sleeves: "rolled",
    outfit: "apron", prop: "scissors", screen: "booking", still: "/characters/salon.webp?v=4", extras: ["flower"],
    story: story("It starts with how people feel when they leave.", "We sketch one simple way to book.", "Styles, prices and colour fill the sketch.", "Your salon takes bookings online."),
  },
  {
    id: "fashion", label: "Fashion designer", accent: "#7B3FC4", accentDark: "#582B91",
    skin: "#DDA680", blush: "#D9705F", hair: { style: "bob", color: "#1E1A20" },
    shirt: "#FBF3E6", trousers: "#2B2730", shoes: "#FFFFFF", sole: "#7B3FC4", sleeves: "long",
    outfit: "blazer", prop: "fabric", screen: "lookbook", still: "/characters/fashion.webp?v=4", jacket: "#2B2730", wear: ["tape"], extras: ["beret"],
    story: story("It starts with the feeling behind the clothes.", "We sketch the pages like a lookbook.", "Cloth, colour and space fill the sketch.", "Your collection has a home."),
  },
  {
    id: "real-estate", label: "Real estate agent", accent: "#1F6FB2", accentDark: "#154F80",
    skin: "#B87B55", blush: "#B9604A", hair: { style: "quiff", color: "#1F1917" },
    shirt: "#FFFFFF", trousers: "#2C3E57", shoes: "#5A3A28", sole: "#1F6FB2", sleeves: "long",
    outfit: "blazer", prop: "key", screen: "listing", still: "/characters/real-estate.webp?v=4", jacket: "#2C3E57", wear: ["tie"], extras: ["beard"],
    story: story("It starts with what buyers want to know.", "We sketch a clear page for each home.", "Photos, prices and maps fill the sketch.", "Buyers can find their home."),
  },
  {
    id: "travel", label: "Travel planner", accent: "#0A9BD1", accentDark: "#076E95",
    skin: "#F0BC98", blush: "#F08A6C", hair: { style: "long", color: "#8A5530" },
    shirt: "#FFF8EC", trousers: "#B98F5E", shoes: "#7A4E30", sole: "#0A9BD1", sleeves: "rolled",
    outfit: "vest", prop: "suitcase", screen: "trip", still: "/characters/travel.webp?v=4", jacket: "#D9B98A", wear: ["scarf"], extras: ["sunHat"],
    story: story("It starts with a place people dream about.", "We sketch the way from dream to booking.", "Places, dates and colour fill the sketch.", "Travellers can book a tour."),
  },
  {
    id: "photographer", label: "Photographer", accent: "#4A6FA5", accentDark: "#33507A",
    skin: "#7D4E35", blush: "#9A4A38", hair: { style: "afro", color: "#1C1513" },
    shirt: "#F4EFE6", trousers: "#3A3F4B", shoes: "#FFFFFF", sole: "#4A6FA5", sleeves: "long",
    outfit: "vest", prop: "camera", screen: "gallery", still: "/characters/photographer.webp?v=4", jacket: "#5F7FAE", wear: ["strap"],
    story: story("It starts with how you see the world.", "We sketch quiet pages around your photos.", "Your pictures fill the sketch.", "Your gallery is open."),
  },
  {
    id: "events", label: "Event planner", accent: "#F4587A", accentDark: "#B8375A",
    skin: "#E3A880", blush: "#E5705F", hair: { style: "ponytail", color: "#5A3020" },
    shirt: "#FFF8EC", trousers: "#3B3350", shoes: "#FFFFFF", sole: "#F4587A", sleeves: "long",
    outfit: "blazer", prop: "balloons", screen: "event", still: "/characters/events.webp?v=4", jacket: "#F4708C", extras: ["headset"],
    story: story("It starts with the moment guests will remember.", "We sketch the invitation and the sign-up.", "Dates, faces and colour fill the sketch.", "Guests can register."),
  },
  {
    id: "manufacturer", label: "Manufacturer", accent: "#F2A900", accentDark: "#B07A00",
    skin: "#C58A63", blush: "#C4654C", hair: { style: "short", color: "#3A2A20" },
    shirt: "#3F6B9E", trousers: "#37485E", shoes: "#6B4A32", sole: "#F2A900", sleeves: "long",
    outfit: "vest", prop: "gear", screen: "catalogue", still: "/characters/manufacturer.webp?v=4", jacket: "#F6B21A", wear: ["bands"], extras: ["hardHat", "moustache"],
    story: story("It starts with what makes your products good.", "We sketch a catalogue that is easy to search.", "Products, sizes and details fill the sketch.", "Buyers can find every product."),
  },
  {
    id: "developer", label: "Developer", accent: "#5B5BD6", accentDark: "#40409C",
    skin: "#F3C6A5", blush: "#EB8D74", hair: { style: "quiff", color: "#6B3F22" },
    shirt: "#5353C4", trousers: "#2F323B", shoes: "#FFFFFF", sole: "#5B5BD6", sleeves: "long",
    outfit: "hoodie", prop: "keyboard", screen: "code", still: "/characters/developer.webp?v=4", extras: ["headphones", "beard"],
    story: story("It starts with the problem, not the code.", "We sketch how the parts fit together.", "Clean parts fill the sketch, one by one.", "The build is live."),
  },
  {
    id: "ui-designer", label: "UI designer", accent: "#FF6B4A", accentDark: "#C24428",
    skin: "#9C6647", blush: "#B4553E", hair: { style: "buns", color: "#241815" },
    shirt: "#FFF3E6", trousers: "#38405A", shoes: "#FFFFFF", sole: "#FF6B4A", sleeves: "long",
    outfit: "tee", prop: "pen", screen: "design", still: "/characters/ui-designer.webp?v=4", wear: ["stripes"],
    story: story("It starts with one idea worth drawing.", "We sketch the layout around that idea.", "Type, colour and shape fill the sketch.", "The design is live."),
  },
  {
    id: "it-company", label: "IT company owner", accent: "#0F6FDE", accentDark: "#0A4E9E",
    skin: "#E5B08A", blush: "#DE7F63", hair: { style: "crop", color: "#33302F" },
    shirt: "#F4F7FB", trousers: "#30343F", shoes: "#2B2B30", sole: "#0F6FDE", sleeves: "long",
    outfit: "blazer", prop: "tablet", screen: "network", still: "/characters/it-company.webp?v=4", jacket: "#3C4250", wear: ["badge"], extras: ["glasses"],
    story: story("It starts with what your company does best.", "We sketch how services connect.", "Services, proof and colour fill the sketch.", "Your company looks sharp online."),
  },
  {
    id: "data", label: "Data specialist", accent: "#00937A", accentDark: "#006B59",
    skin: "#6A4330", blush: "#8E4636", hair: { style: "wavy", color: "#17110F" },
    shirt: "#FFFFFF", trousers: "#33424A", shoes: "#FFFFFF", sole: "#00937A", sleeves: "rolled",
    outfit: "cardigan", prop: "bars", screen: "charts", still: "/characters/data.webp?v=4", jacket: "#12A58B", extras: ["glasses"],
    story: story("It starts with the question behind the numbers.", "We sketch a dashboard around that question.", "Charts and colour fill the sketch.", "The answer is on one screen."),
  },
  {
    id: "other", label: "Something else", accent: "#8257CC", accentDark: "#6242A3",
    skin: "#EDBD9C", blush: "#EE8A70", hair: { style: "curls", color: "#B5542B" },
    shirt: "#FFE3A6", trousers: "#4B4470", shoes: "#FFFFFF", sole: "#8257CC", sleeves: "long",
    outfit: "jacket", prop: "gift", screen: "surprise", still: "/characters/other.webp?v=4", jacket: "#9A78DC", extras: ["cap"],
    story: story("It starts with what makes you different.", "We sketch something made only for you.", "Your colours and words fill the sketch.", "There is nothing else like it."),
  },
];
const HATS: Extra[] = ["chefHat", "hardHat", "beret", "sunHat", "cap"];
/** Hats and high hair need more headroom. */
export const isTall = (c: CharacterConfig) => ["bun", "afro", "buns"].includes(c.hair.style) || !!c.extras?.some((e) => HATS.includes(e));
export const getCharacter = (id?: string | null) => CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
