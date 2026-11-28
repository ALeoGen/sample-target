import { once } from "node:events";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterEach, expect, test } from "vitest";
import { greetingServer, start } from "../src/server.ts";

const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(
    servers
      .splice(0)
      .map((server) => new Promise((done) => server.close(done))),
  );
});

async function listening(server: Server): Promise<string> {
  servers.push(server);
  if (!server.listening) await once(server, "listening");
  const { address, port } = server.address() as AddressInfo;
  return `http://${address}:${String(port)}`;
}

/** Asks the page, giving up after two seconds so a silent server fails fast. */
const ask = (url: string, method = "GET") =>
  fetch(url, { method, signal: AbortSignal.timeout(2000) });

test("the page greets a stranger", async () => {
  const base = await listening(greetingServer().listen(0, "127.0.0.1"));
  const response = await ask(`${base}/`);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(await response.text()).toBe(
    [
      "<!doctype html>",
      '<html lang="en">',
      '<head><meta charset="utf-8"><title>Greeting</title></head>',
      "<body><h1>Hello, stranger.</h1></body>",
      "</html>",
      "",
    ].join("\n"),
  );
});

test.each([
  ["/other", "GET"],
  ["/?x", "GET"],
  ["/", "POST"],
])("%s by %s is not found", async (path, method) => {
  const base = await listening(greetingServer().listen(0, "127.0.0.1"));
  const response = await ask(`${base}${path}`, method);
  expect(response.status).toBe(404);
  expect(response.headers.get("content-type")).toBe(
    "text/plain; charset=utf-8",
  );
  expect(await response.text()).toBe("Not found.\n");
});

test("the app starts on this machine only, on the port it is given", async () => {
  const base = await listening(start({ PORT: "0" }));
  expect(base).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  expect(base).not.toMatch(/:8080$/);
  expect((await ask(`${base}/`)).status).toBe(200);
});

test("without a port, the app starts on 8080", async () => {
  expect(await listening(start({}))).toBe("http://127.0.0.1:8080");
});
