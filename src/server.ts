import { createServer, type Server } from "node:http";
import { greeting } from "./greeting.ts";

const page = (body: string) =>
  [
    "<!doctype html>",
    '<html lang="en">',
    '<head><meta charset="utf-8"><title>Greeting</title></head>',
    `<body>${body}</body>`,
    "</html>",
    "",
  ].join("\n");

/** Makes text safe to put in the page: it shows as typed, never as markup. */
const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

/** Asks for the visitor's name; the browser refuses an empty or spaces-only box. */
const askForName = [
  "<h1>What is your name?</h1>",
  '<form method="get" action="/">',
  '<input name="name" required pattern=".*\\S.*" aria-label="Your name">',
  '<button type="submit">Greet me</button>',
  "</form>",
].join("");

/** The one-page app: GET / greets the name in the address, or asks for one; anything else is not found. */
export function greetingServer(): Server {
  return createServer((request, response) => {
    // The request-target goes after the host, so it can never be read as one,
    // and a target that makes no address (such as `//`) is simply not found.
    const url = URL.parse(`http://localhost${String(request.url)}`);
    if (
      request.method !== "GET" ||
      url?.host !== "localhost" ||
      url.pathname !== "/"
    ) {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("Not found.\n");
      return;
    }
    const text = greeting(url.searchParams.get("name"));
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(
      page(text === undefined ? askForName : `<h1>${escapeHtml(text)}</h1>`),
    );
  });
}

/** Starts the app on this machine only, on PORT or 8080. */
export function start(env: NodeJS.ProcessEnv): Server {
  return greetingServer().listen(Number(env["PORT"] ?? "8080"), "127.0.0.1");
}
