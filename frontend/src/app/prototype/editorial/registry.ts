import type { ComponentType } from "react";

import { BroadsheetFeeds } from "./directions/broadsheet/feeds";
import { BroadsheetList } from "./directions/broadsheet/list";

/**
 * One type pairing of the mock: a typeface for each of the three type roles
 * (display, text, label). The typefaces themselves are set in the token block
 * for its `id` in `editorial.css`.
 */
export interface Pairing {
  /** Matches the `data-pairing` token block in `editorial.css`, and the URL's `pairing` value. */
  id: string;
  name: string;
}

const CASLON: Pairing = { id: "caslon", name: "Caslon" };

export const PAIRINGS: Pairing[] = [
  CASLON,
  { id: "newsreader", name: "Newsreader" },
  { id: "source-serif", name: "Source Serif" },
  { id: "literata", name: "Literata" },
  { id: "playfair", name: "Playfair" },
];

/**
 * One editorial direction of the mock. Each direction owns its components and
 * shares no layout with the others; its colours and sizes live in the token
 * block for its `id` in `editorial.css`.
 */
export interface Direction {
  /** Matches the `data-direction` token block in `editorial.css`. */
  id: string;
  name: string;
  /** The pairing the direction shows until another one is chosen. */
  pairing: Pairing;
  List: ComponentType;
  Feeds: ComponentType;
}

export const DIRECTIONS: Direction[] = [
  {
    id: "broadsheet",
    name: "Broadsheet",
    pairing: CASLON,
    List: BroadsheetList,
    Feeds: BroadsheetFeeds,
  },
];

/** A view of the mock. Its `id` is the URL's `view` value. */
export const VIEWS = [
  { id: "list", name: "List" },
  { id: "feeds", name: "Feeds" },
] as const;

export type ViewId = (typeof VIEWS)[number]["id"];
