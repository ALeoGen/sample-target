import { runInNewContext } from "node:vm";
import { expect, test } from "vitest";
import { askForName, greeting } from "../src/greeting.ts";

test.each([
  ["Sam", "Hello, Sam!"],
  [" Ada ", "Hello,  Ada !"],
  ["<b>Sam</b>", "Hello, <b>Sam</b>!"],
])("the name %j is greeted as %j", (name, text) => {
  expect(greeting(name)).toBe(text);
});

test.each([[null], [""], ["   "]])(
  "no name in %j gives no greeting",
  (name) => {
    expect(greeting(name)).toBeUndefined();
  },
);

/** Runs the browser's script with a pop-up that answers `answer`. */
function ask(answer: string | null) {
  const questions: unknown[] = [];
  const heading = { textContent: "" };
  runInNewContext(askForName, {
    prompt: (question: unknown) => {
      questions.push(question);
      return answer;
    },
    document: {
      querySelector: (selector: unknown) =>
        selector === "h1" ? heading : null,
    },
  });
  return { questions, text: heading.textContent };
}

test("the pop-up asks for the visitor's name", () => {
  expect(ask("Ada").questions).toEqual(["What's your name?"]);
});

test.each([
  ["Ada", "Hello, Ada!"],
  [null, "Hello, stranger!"],
  ["", "Hello, stranger!"],
  ["  ", "Hello, stranger!"],
  ["<b>Sam</b>", "Hello, <b>Sam</b>!"],
])("answering %j shows %j", (answer, text) => {
  expect(ask(answer).text).toBe(text);
});
