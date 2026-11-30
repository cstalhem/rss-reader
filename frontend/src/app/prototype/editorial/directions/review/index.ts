import "./review.css";

import type { Direction } from "../../registry";
import { ReviewFeeds } from "./feeds";
import { ReviewList } from "./list";

export const review: Direction = {
  id: "review",
  name: "Review",
  pairing: "literata",
  List: ReviewList,
  Feeds: ReviewFeeds,
};
