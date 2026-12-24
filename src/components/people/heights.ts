import type { AudienceId } from "@/data/audiences";
/** How high each person reaches with hair or hat, how tall their body is, and how far ears or hat reach to one side, in world units (heights.test.ts keeps these true). The hero sizes everyone with them. */
export const HEIGHTS: Record<AudienceId, [crown: number, tall: number, half: number]> = {
  "shop-owner": [2.13, 1, 0.267], restaurant: [2.27, 1.02, 0.289], college: [2.04, 0.97, 0.256], startup: [2.04, 0.98, 0.262], doctor: [2.13, 1.03, 0.269], teacher: [2.07, 1, 0.271], trainer: [2.19, 1.05, 0.281], salon: [2.07, 1, 0.267], fashion: [2.22, 1.05, 0.324],
  "real-estate": [2.25, 1.06, 0.289], travel: [2.09, 1, 0.388], photographer: [2.24, 1.04, 0.315], events: [2.05, 0.98, 0.267], manufacturer: [2.15, 1.02, 0.284], developer: [2.21, 1.04, 0.290], "ui-designer": [2.05, 0.96, 0.257], "it-company": [2.13, 1.03, 0.275], data: [2.07, 1, 0.263], other: [1.99, 0.95, 0.254],
};
/** Where the hero cuts the body, near the waist. */
export const cutOf = (id: AudienceId) => HEIGHTS[id][1] * 0.98;
/** The top of the head in the hero, where everyone stands with a slightly shorter neck. */
export const crownOf = (id: AudienceId) => HEIGHTS[id][0] - 0.094 * HEIGHTS[id][1];
