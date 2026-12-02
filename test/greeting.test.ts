import { expect, test } from "vitest";
import { greeting } from "../src/greeting.ts";

test.each([
  ["Sam", "Hello, Sam!"],
  [" Ada ", "Hello,  Ada !"],
  ["<b>Sam</b>", "Hello, <b>Sam</b>!"],
])("the name %j is greeted as %j", (name, text) => {
  expect(greeting(name)).toBe(text);
});

test.each([[null], [""], ["   "]])(
  "no name in %j greets a stranger",
  (name) => {
    expect(greeting(name)).toBe("Hello, stranger!");
  },
);
