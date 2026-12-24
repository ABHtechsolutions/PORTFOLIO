import type { AudienceId } from "@/data/audiences";
/** How high each person reaches with hair or hat, how tall their body is, and how far ears or hat reach to one side, in world units (heights.test.ts keeps these true). The hero sizes everyone with them. */
export const HEIGHTS: Record<AudienceId, [crown: number, tall: number, half: number]> = {
  "shop-owner": [2.13, 1, 0.291], restaurant: [2.27, 1.02, 0.306], college: [2.04, 0.97, 0.278], startup: [2.03, 0.98, 0.285], doctor: [2.13, 1.03, 0.294], teacher: [2.07, 1, 0.295], trainer: [2.18, 1.05, 0.305], salon: [2.07, 1, 0.291], fashion: [2.22, 1.05, 0.324],
  "real-estate": [2.24, 1.06, 0.314], travel: [2.09, 1, 0.388], photographer: [2.25, 1.04, 0.317], events: [2.05, 0.98, 0.285], manufacturer: [2.15, 1.02, 0.308], developer: [2.21, 1.04, 0.302], "ui-designer": [2.06, 0.96, 0.279], "it-company": [2.13, 1.03, 0.299], data: [2.07, 1, 0.287], other: [1.99, 0.95, 0.276],
};
/** Where the hero cuts the body, near the waist. */
export const cutOf = (id: AudienceId) => HEIGHTS[id][1] * 0.98;
/** The top of the head in the hero, where everyone stands with a slightly shorter neck. */
export const crownOf = (id: AudienceId) => HEIGHTS[id][0] - 0.072 * HEIGHTS[id][1];
