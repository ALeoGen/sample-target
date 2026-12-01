import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { request, type Server } from "node:http";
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

/** The whole page, with this markup in its body. */
const pageWith = (body: string) =>
  [
    "<!doctype html>",
    '<html lang="en">',
    '<head><meta charset="utf-8"><title>Greeting</title></head>',
    `<body>${body}</body>`,
    "</html>",
    "",
  ].join("\n");

test.each([
  ["/?name=Sam", "Sam"],
  ["/?name=S%C3%A1m%20Lee", "Sám Lee"],
])("%s greets the visitor by the name in the address", async (path, name) => {
  const base = await listening(greetingServer().listen(0, "127.0.0.1"));
  const response = await ask(`${base}${path}`);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(await response.text()).toBe(pageWith(`<h1>Hello, ${name}</h1>`));
});

const askingPage = pageWith(
  [
    "<h1>What is your name?</h1>",
    '<form method="get" action="/">',
    '<input name="name" required pattern=".*\\S.*" aria-label="Your name">',
    '<button type="submit">Greet me</button>',
    "</form>",
  ].join(""),
);

test.each(["/", "/?x", "/?name=", "/?name=%20%20"])(
  "%s carries no name, so the page asks for one",
  async (path) => {
    const base = await listening(greetingServer().listen(0, "127.0.0.1"));
    const response = await ask(`${base}${path}`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/html; charset=utf-8",
    );
    const body = await response.text();
    expect(body).toBe(askingPage);
    expect(body).not.toContain("Hello, ");
  },
);

test("a name with markup in it is shown as text", async () => {
  const base = await listening(greetingServer().listen(0, "127.0.0.1"));
  const response = await ask(
    `${base}/?name=%3Cb%3EBo%3C%2Fb%3E%20%26%20%22%27`,
  );
  const body = await response.text();
  expect(body).toBe(
    pageWith("<h1>Hello, &lt;b&gt;Bo&lt;/b&gt; &amp; &quot;&#39;</h1>"),
  );
  expect(body).not.toContain("<b>");
});

test.each([
  ["&", "&amp;"],
  ["<", "&lt;"],
  [">", "&gt;"],
  ['"', "&quot;"],
  ["'", "&#39;"],
])("%s in a name is shown as %s", async (character, escaped) => {
  const base = await listening(greetingServer().listen(0, "127.0.0.1"));
  const response = await ask(
    `${base}/?name=${encodeURIComponent(`a${character}b`)}`,
  );
  expect(await response.text()).toBe(pageWith(`<h1>Hello, a${escaped}b</h1>`));
});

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

test.each(["//", "//x", "//?name=Sam", "*", "*?name=Sam", "*:99999"])(
  "%s, which is no address on this site, is not found",
  async (path) => {
    const base = await listening(greetingServer().listen(0, "127.0.0.1"));
    const { status, body } = await new Promise<{
      status: number | undefined;
      body: string;
    }>((done, fail) => {
      request(`${base}/`, { path, timeout: 2000 }, (response) => {
        let text = "";
        response.setEncoding("utf8");
        response.on("data", (chunk: string) => (text += chunk));
        response.on("end", () => {
          done({ status: response.statusCode, body: text });
        });
      })
        .on("error", fail)
        .on("timeout", function (this: { destroy: (e: Error) => void }) {
          this.destroy(new Error("timed out"));
        })
        .end();
    });
    expect(status).toBe(404);
    expect(body).toBe("Not found.\n");
  },
);

test("the app starts on this machine only, on the port it is given", async () => {
  const base = await listening(start({ PORT: "0" }));
  expect(base).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  expect(base).not.toMatch(/:8080$/);
  expect((await ask(`${base}/`)).status).toBe(200);
});

test("without a port, the app starts on 8080", async () => {
  expect(await listening(start({}))).toBe("http://127.0.0.1:8080");
});
