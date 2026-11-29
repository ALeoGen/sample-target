import { createServer, type Server } from "node:http";
import { greeting } from "./greeting.ts";

const escapes = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
} as const;

/** The text as HTML, so whatever it holds shows as text. */
const escaped = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (character) => escapes[character as keyof typeof escapes],
  );

const page = (text: string) =>
  [
    "<!doctype html>",
    '<html lang="en">',
    '<head><meta charset="utf-8"><title>Greeting</title></head>',
    `<body><h1>${escaped(text)}</h1></body>`,
    "</html>",
    "",
  ].join("\n");

/**
 * What the page is asked for: the name to greet (undefined when not given),
 * or null when this is not the page. The raw target is never normalized.
 */
function asked(
  method: string | undefined,
  target: string,
): { name: string | undefined } | null {
  const mark = target.indexOf("?");
  const path = mark === -1 ? target : target.slice(0, mark);
  if (method !== "GET" || path !== "/") return null;
  if (mark === -1) return { name: undefined };
  const query = new URLSearchParams(target.slice(mark + 1));
  const names = query.getAll("name");
  if (query.size !== 1 || names.length !== 1) return null;
  return { name: names[0] };
}

/** The one-page app: GET / answers with the greeting, by `?name=` when given; anything else is not found. */
export function greetingServer(): Server {
  return createServer((request, response) => {
    const ask = asked(request.method, String(request.url));
    if (ask === null) {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("Not found.\n");
      return;
    }
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(page(greeting(ask.name)));
  });
}

/** Starts the app on this machine only, on PORT or 8080. */
export function start(env: NodeJS.ProcessEnv): Server {
  return greetingServer().listen(Number(env["PORT"] ?? "8080"), "127.0.0.1");
}
