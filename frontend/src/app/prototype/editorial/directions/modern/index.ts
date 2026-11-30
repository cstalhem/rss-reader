import "./modern.css";

import type { Direction } from "../../registry";
import { ModernFeeds } from "./feeds";
import { ModernList } from "./list";

export const modern: Direction = {
  id: "modern",
  name: "Modern editorial",
  // Playfair Display has the heavy weights the direction's headlines are set in.
  pairing: "playfair",
  List: ModernList,
  Feeds: ModernFeeds,
};
