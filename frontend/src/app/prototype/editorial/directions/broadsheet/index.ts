import "./broadsheet.css";

import type { Direction } from "../../registry";
import { BroadsheetFeeds } from "./feeds";
import { BroadsheetList } from "./list";

export const broadsheet: Direction = {
  id: "broadsheet",
  name: "Broadsheet",
  pairing: "caslon",
  List: BroadsheetList,
  Feeds: BroadsheetFeeds,
};
