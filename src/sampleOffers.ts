import type { Offer } from "./cost";

export const SCHOOL_NAME_MAX_LENGTH = 120;

const SAMPLE_OFFER_DATA: ReadonlyArray<Offer> = [
  {
    name: "Offer A",
    cost: 1600000,
    aid: 400000,
    years: 1,
    checked: false,
  },
  {
    name: "Offer B",
    cost: 1700000,
    aid: 300000,
    years: 4,
    checked: false,
  },
];

export function createSampleOffers(): Offer[] {
  return SAMPLE_OFFER_DATA.map((offer) => ({ ...offer }));
}
