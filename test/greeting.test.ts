import { expect, test } from "vitest";
import { greeting } from "../src/greeting.ts";

test("a name is greeted by that name", () => {
  expect(greeting("Ada")).toBe("Hello, Ada!");
});

test("any other name is greeted the same way", () => {
  expect(greeting("Grace Hopper")).toBe("Hello, Grace Hopper!");
});

test("a name beyond ASCII is greeted exactly", () => {
  expect(greeting("Zoë")).toBe("Hello, Zoë!");
});

test("without a name, the page greets a stranger", () => {
  expect(greeting(undefined)).toBe("Hello, stranger!");
});

test("an empty name greets a stranger", () => {
  expect(greeting("")).toBe("Hello, stranger!");
});
