import { expect, it } from "vitest";
import { ASK, INTROS, REPLIES } from "./chat";
it("conversation lines are under 10 words", () => [...Object.values(INTROS), ...REPLIES, ASK].forEach((l) => expect(l.split(/\s+/).length, l).toBeLessThan(10)));
