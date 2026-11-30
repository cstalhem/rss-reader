import "./modernist.css";

import type { Direction } from "../../registry";
import { ModernistFeeds } from "./feeds";
import { ModernistList } from "./list";

export const modernist: Direction = {
  id: "modernist",
  name: "Modernist",
  // Libre Franklin for the sans headlines, over Source Serif 4 for the text.
  pairing: "source-serif",
  List: ModernistList,
  Feeds: ModernistFeeds,
};
