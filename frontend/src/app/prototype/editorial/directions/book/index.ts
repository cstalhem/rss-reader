import "./book.css";

import type { Direction } from "../../registry";
import { BookFeeds } from "./feeds";
import { BookList } from "./list";

export const book: Direction = {
  id: "book",
  name: "Book",
  pairing: "literata",
  List: BookList,
  Feeds: BookFeeds,
};
