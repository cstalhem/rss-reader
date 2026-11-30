import "./magazine.css";

import type { Direction } from "../../registry";
import { MagazineFeeds } from "./feeds";
import { MagazineList } from "./list";

export const magazine: Direction = {
  id: "magazine",
  name: "Magazine",
  pairing: "newsreader",
  List: MagazineList,
  Feeds: MagazineFeeds,
};
