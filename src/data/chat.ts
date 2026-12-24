import type { AudienceId } from "./audiences";

/** Idle conversation on the character screen. Every line stays under 10 words (checked by a unit test). */
export const INTROS: Record<AudienceId, string> = {
  "shop-owner": "I run a shop. I want orders online.",
  restaurant: "I serve food. I need table bookings.",
  college: "I'm a student. Our college needs one portal.",
  startup: "I have an idea. I'm here to launch it.",
  doctor: "I'm a doctor. Patients need easy appointments.",
  teacher: "I teach. I want my courses online.",
  trainer: "I run a gym. I need more members.",
  salon: "I own a salon. Booking should be simple.",
  fashion: "I design clothes. They deserve a lookbook.",
  "real-estate": "I sell property. Buyers need clear listings.",
  travel: "I plan trips. I want tour bookings.",
  photographer: "I take photos. My work needs a gallery.",
  events: "I plan events. Guests should register easily.",
  manufacturer: "We make products. Buyers need a catalogue.",
  developer: "I write code. I like clean builds.",
  "ui-designer": "I design screens. Ideas come first.",
  "it-company": "I run an IT firm. We need a website.",
  data: "I work with data. I need clear dashboards.",
  other: "My business is different. Can you help?",
};
export const REPLIES = ["ABH starts with your idea.", "They listen first, then design.", "Pick me and see your website."];
export const ASK = "Which one are you?";
