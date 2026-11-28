import { createServer, type Server } from "node:http";
import { greeting } from "./greeting.ts";

const page = (text: string) =>
  [
    "<!doctype html>",
    '<html lang="en">',
    '<head><meta charset="utf-8"><title>Greeting</title></head>',
    `<body><h1>${text}</h1></body>`,
    "</html>",
    "",
  ].join("\n");

/** The one-page app: GET / answers with the greeting; anything else is not found. */
export function greetingServer(): Server {
  return createServer((request, response) => {
    if (request.method !== "GET" || request.url !== "/") {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("Not found.\n");
      return;
    }
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(page(greeting()));
  });
}

/** Starts the app on this machine only, on PORT or 8080. */
export function start(env: NodeJS.ProcessEnv): Server {
  return greetingServer().listen(Number(env["PORT"] ?? "8080"), "127.0.0.1");
}
