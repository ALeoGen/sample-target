import { expect, test } from "vitest";
import { greeting } from "../src/greeting.ts";

test("everyone is greeted as a stranger", () => {
  expect(greeting()).toBe("Hello, stranger.");
});
