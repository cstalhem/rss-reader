import "./blend.css";

import type { Direction } from "../../registry";
import { BlendFeeds } from "./feeds";
import { BlendList } from "./list";

export const blend: Direction = {
  id: "blend",
  name: "Blend",
  pairing: "newsreader-source-serif",
  List: BlendList,
  Feeds: BlendFeeds,
};
