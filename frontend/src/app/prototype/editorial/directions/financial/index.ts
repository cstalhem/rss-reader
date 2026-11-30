import "./financial.css";

import type { Direction } from "../../registry";
import { FinancialFeeds } from "./feeds";
import { FinancialList } from "./list";

export const financial: Direction = {
  id: "financial",
  name: "Financial daily",
  pairing: "source-serif",
  List: FinancialList,
  Feeds: FinancialFeeds,
};
