import type { ComponentType } from "react";

import { BroadsheetFeeds } from "./directions/broadsheet/feeds";
import { BroadsheetList } from "./directions/broadsheet/list";

/**
 * One editorial direction of the mock. Each direction owns its components and
 * shares no layout with the others; its colours and sizes live in the token
 * block for its `id` in `editorial.css`.
 */
export interface Direction {
  /** Matches the `data-direction` token block in `editorial.css`. */
  id: string;
  name: string;
  List: ComponentType;
  Feeds: ComponentType;
}

export const DIRECTIONS: Direction[] = [
  {
    id: "broadsheet",
    name: "Broadsheet",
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
