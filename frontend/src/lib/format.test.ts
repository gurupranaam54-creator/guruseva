import { expect, test } from "vitest";

import { fromPacificInput, toPacificInput } from "./format";

test.each([
  ["2027-01-04T17:40", "2027-01-05T01:40:00.000Z"], // winter
  ["2027-07-05T17:40", "2027-07-06T00:40:00.000Z"], // summer
  ["2027-03-14T17:40", "2027-03-15T00:40:00.000Z"], // the day clocks go forward
  ["2027-11-07T17:40", "2027-11-08T01:40:00.000Z"], // the day clocks go back
  ["2027-01-04T00:00", "2027-01-04T08:00:00.000Z"], // midnight
])("%s in Portland is %s", (local, iso) => {
  expect(fromPacificInput(local)).toBe(iso);
  expect(toPacificInput(iso)).toBe(local);
});
