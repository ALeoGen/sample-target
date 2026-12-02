import { createServer, type Server } from "node:http";
import { askForName, greeting } from "./greeting.ts";

/** Makes text safe to put in the page as plain text. */
const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** The page's look: its heading on a night sky with a moon, stars and hills. */
const style = [
  "body{margin:0;min-height:100vh;display:grid;place-items:center;",
  "font-family:system-ui,sans-serif;background-color:#141836;",
  "background-image:",
  "radial-gradient(circle at 78% 22%,#fff6d5 0 5%,#ffe9a0 5.5%,transparent 6.5%),",
  "radial-gradient(circle at 78% 22%,rgba(255,233,160,.35),transparent 22%),",
  "radial-gradient(circle at 12% 18%,#fff 0 1.5px,transparent 2.5px),",
  "radial-gradient(circle at 35% 9%,#fff 0 1px,transparent 2px),",
  "radial-gradient(circle at 58% 30%,#fff 0 1.5px,transparent 2.5px),",
  "radial-gradient(circle at 90% 45%,#fff 0 1px,transparent 2px),",
  "radial-gradient(circle at 24% 40%,#fff 0 1px,transparent 2px),",
  "radial-gradient(ellipse 70% 30% at 20% 100%,#1f4d3a 0 99%,transparent 100%),",
  "radial-gradient(ellipse 80% 35% at 85% 100%,#2b6b4f 0 99%,transparent 100%),",
  "linear-gradient(#0b0e2a,#3a2f6b 60%,#c0587e);",
  "background-attachment:fixed}",
  "h1{color:#fff;background:rgba(0,0,0,.55);padding:.5em 1em;border-radius:.4em}",
].join("");

const page = (body: string) =>
  [
    "<!doctype html>",
    '<html lang="en">',
    `<head><meta charset="utf-8"><title>Greeting</title><style>${style}</style></head>`,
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
