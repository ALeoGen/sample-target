import { once } from "node:events";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterEach, expect, test } from "vitest";
import { askForName } from "../src/greeting.ts";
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

const page = (body: string) =>
  [
    "<!doctype html>",
    '<html lang="en">',
    '<head><meta charset="utf-8"><title>Greeting</title></head>',
    `<body>${body}</body>`,
    "</html>",
    "",
  ].join("\n");

/** Gets a path that should answer with a page, and gives the page's text. */
async function pageAt(path: string): Promise<string> {
  const base = await listening(greetingServer().listen(0, "127.0.0.1"));
  const response = await ask(`${base}${path}`);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
  return response.text();
}

test("a name in the address is greeted straight away, with no pop-up", async () => {
  const text = await pageAt("/?name=Sam");
  expect(text).toBe(page("<h1>Hello, Sam!</h1>"));
  expect(text).not.toContain("<script>");
});

test("a name in the address is shown as plain text", async () => {
  expect(await pageAt("/?name=%3Cb%3ESam%3C%2Fb%3E")).toBe(
    page("<h1>Hello, &lt;b&gt;Sam&lt;/b&gt;!</h1>"),
  );
});

test.each([
  ["a%26b", "Hello, a&amp;b!"],
  ["a%3Cb", "Hello, a&lt;b!"],
  ["a%3Eb", "Hello, a&gt;b!"],
])("the name %s is shown as %s", async (name, text) => {
  expect(await pageAt(`/?name=${name}`)).toBe(page(`<h1>${text}</h1>`));
});

test.each(["/", "/?x", "/?name=", "/?name=%20%20"])(
  "%s asks for a name",
  async (path) => {
    expect(await pageAt(path)).toBe(
      page(`<h1></h1><script>${askForName}</script>`),
    );
  },
);

test.each([
  ["/other", "GET"],
  ["/other?name=Sam", "GET"],
  ["/", "POST"],
  ["/?name=Sam", "POST"],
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
