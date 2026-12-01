import type { ComponentType } from "react";

import { blend } from "./directions/blend";
import { book } from "./directions/book";
import { broadsheet } from "./directions/broadsheet";
import { financial } from "./directions/financial";
import { magazine } from "./directions/magazine";
import { modern } from "./directions/modern";
import { modernist } from "./directions/modernist";
import { review } from "./directions/review";

/**
 * The type pairings of the mock: a typeface for each of the three type roles
 * (display, text, label). An `id` is the URL's `pairing` value, and matches
 * the `data-pairing` token block in `editorial.css` that sets the typefaces.
 */
export const PAIRINGS = [
  { id: "caslon", name: "Caslon" },
  { id: "newsreader", name: "Newsreader" },
  { id: "source-serif", name: "Source Serif" },
  { id: "literata", name: "Literata" },
  { id: "playfair", name: "Playfair" },
  // A heading face over another text face, to judge the body text apart from
  // the headings (#173).
  { id: "newsreader-source-serif", name: "Newsreader / Source Serif 4" },
  { id: "newsreader-literata", name: "Newsreader / Literata" },
] as const;

export type PairingId = (typeof PAIRINGS)[number]["id"];

/**
 * One editorial direction of the mock. A direction is one folder,
 * `directions/<id>/`, that owns its components and its stylesheet and shares
 * no layout with the others. The folder's `index.ts` exports this object.
 */
export interface Direction {
  /** The URL's `direction` value, and the `data-direction` its stylesheet's token blocks are keyed by. */
  id: string;
  /** The name in the mock bar's direction switch. */
  name: string;
  /** The pairing the direction shows until another one is chosen. */
  pairing: PairingId;
  /** The article list. It also renders the reader, and the spread, for the open article. */
  List: ComponentType;
  Feeds: ComponentType;
}

/**
 * Every direction, in the order of #152 D4, then Blend, which combines parts
 * of the seven (#173). The first one shows when the URL names none. Adding a direction is one import above and one entry here.
 */
export const DIRECTIONS: Direction[] = [
  broadsheet,
  magazine,
  modern,
  book,
  review,
  financial,
  modernist,
  blend,
];

/** A view of the mock. Its `id` is the URL's `view` value. */
export const VIEWS = [
  { id: "list", name: "List" },
  { id: "feeds", name: "Feeds" },
] as const;

export type ViewId = (typeof VIEWS)[number]["id"];
