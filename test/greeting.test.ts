import { expect, test } from "vitest";
import { greeting } from "../src/greeting.ts";

test.each([
  ["Sam", "Hello, Sam"],
  ["  Sam ", "Hello,   Sam "],
  ["<b>&", "Hello, <b>&"],
])("%j is greeted by exactly that name", (name, expected) => {
  expect(greeting(name)).toBe(expected);
});

test.each([null, undefined, "", "   ", "\t"])(
  "%j is no name, so there is no greeting",
  (name) => {
    expect(greeting(name)).toBeUndefined();
  },
);
