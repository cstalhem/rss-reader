"use client";

import { MockBar } from "./mock-bar";
import { DIRECTIONS } from "./registry";

export function EditorialMock() {
  const direction = DIRECTIONS[0];
  const List = direction.List;
  return (
    <div className="editorial-mock" data-direction={direction.id}>
      <List />
      <MockBar directionName={direction.name} />
    </div>
  );
}
