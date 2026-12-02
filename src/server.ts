import { createServer, type Server } from "node:http";
import { askForName, greeting } from "./greeting.ts";

/** Makes text safe to put in the page as plain text. */
const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const page = (body: string) =>
  [
    "<!doctype html>",
    '<html lang="en">',
    '<head><meta charset="utf-8"><title>Greeting</title></head>',
    `<body>${body}</body>`,
    "</html>",
    "",
  ].join("\n");

/**
 * The one-page app: GET / answers with the greeting for the name in the
 * address, or with a page that asks for one; anything else is not found.
 */
export function greetingServer(): Server {
  return createServer((request, response) => {
    const target = String(request.url);
    if (
      request.method !== "GET" ||
      !(target === "/" || target.startsWith("/?"))
    ) {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("Not found.\n");
      return;
    }
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    const text = greeting(new URLSearchParams(target.slice(1)).get("name"));
    response.end(
      page(
        text === undefined
          ? `<h1></h1><script>${askForName}</script>`
          : `<h1>${escapeHtml(text)}</h1>`,
      ),
    );
  });
}

/** Starts the app on this machine only, on PORT or 8080. */
export function start(env: NodeJS.ProcessEnv): Server {
  return greetingServer().listen(Number(env["PORT"] ?? "8080"), "127.0.0.1");
}
