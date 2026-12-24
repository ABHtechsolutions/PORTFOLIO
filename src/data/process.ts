export type Stage = { n: string; title: string; short: string; we: string[]; you: string[]; get: string[] };

/** DRAFT process. Adjust to how the company really works. */
export const STAGES: Stage[] = [
  { n: "01", title: "Listen", short: "We learn about your business, your customers and your goals.", we: ["Hold a discovery call", "Ask about your customers", "Write the project brief"], you: ["Your goals and audience", "Examples you like", "Logo and brand files"], get: ["A written brief", "Scope and timeline"] },
  { n: "02", title: "Concept", short: "We shape one clear idea that every page will support.", we: ["Define the central idea", "Write the key messages", "Plan the pages"], you: ["Feedback on the direction", "Approval of the idea"], get: ["A concept document", "A page plan"] },
  { n: "03", title: "Design", short: "We draw the idea as real screens for phone and desktop.", we: ["Design the key pages", "Choose type, colour and images", "Make a clickable preview"], you: ["Comments on the designs", "Approval before we build"], get: ["Approved designs", "A clickable preview"] },
  { n: "04", title: "Build", short: "We turn the approved design into a working website.", we: ["Build the pages and features", "Add your content", "Share a private preview"], you: ["Final text and images", "Account access where needed"], get: ["A working preview site"] },
  { n: "05", title: "Test", short: "We check it on real devices and fix what we find.", we: ["Test on phones and major browsers", "Check forms and links", "Check speed and keyboard use"], you: ["A final review"], get: ["A test summary", "A site ready to launch"] },
  { n: "06", title: "Launch", short: "We move the site to your domain and check it again.", we: ["Set up domain and hosting", "Go live", "Check everything after launch"], you: ["Your go-ahead", "Domain access if needed"], get: ["Your live website", "Handover notes"] },
  { n: "07", title: "Support", short: "We stay available after launch.", we: ["Answer questions", "Fix problems", "Plan improvements with you"], you: ["Tell us what changes in your business"], get: ["A contact for support", "Agreed updates"] },
];
