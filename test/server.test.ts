import { once } from "node:events";
import { connect, type AddressInfo } from "node:net";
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

const pageWith = (heading: string) =>
  [
    "<!doctype html>",
    '<html lang="en">',
    '<head><meta charset="utf-8"><title>Greeting</title></head>',
    `<body><h1>${heading}</h1></body>`,
    "</html>",
    "",
  ].join("\n");

test("the page greets a stranger", async () => {
  const base = await listening(greetingServer().listen(0, "127.0.0.1"));
  const response = await ask(`${base}/`);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(await response.text()).toBe(pageWith("Hello, stranger!"));
});

test.each([
  ["/?name=Ada", "Hello, Ada!"],
  ["/?name=", "Hello, stranger!"],
  ["/?name=Grace%20Hopper", "Hello, Grace Hopper!"],
  ["/?name=Zo%C3%AB", "Hello, Zoë!"],
  ["/?name=Ada+Lovelace", "Hello, Ada Lovelace!"],
  ["/?name=%3Cb%3E%26", "Hello, &lt;b&gt;&amp;!"],
  ["/?name=%22it%27s%22", "Hello, &quot;it&#39;s&quot;!"],
])("%s greets with %s", async (path, heading) => {
  const base = await listening(greetingServer().listen(0, "127.0.0.1"));
  const response = await ask(`${base}${path}`);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(await response.text()).toBe(pageWith(heading));
});

test.each([
  ["/other", "GET"],
  ["/?x", "GET"],
  ["/", "POST"],
  ["/other?name=Ada", "GET"],
  ["/?name=Ada&x=1", "GET"],
  ["/?name=a&name=b", "GET"],
  ["/?name=Ada", "POST"],
])("%s by %s is not found", async (path, method) => {
  const base = await listening(greetingServer().listen(0, "127.0.0.1"));
  const response = await ask(`${base}${path}`, method);
  expect(response.status).toBe(404);
  expect(response.headers.get("content-type")).toBe(
    "text/plain; charset=utf-8",
  );
  expect(await response.text()).toBe("Not found.\n");
});

interface RawAnswer {
  status: number;
  contentType: string;
  body: string;
}

/** Reads a raw HTTP/1.1 response, joining a chunked body back together. */
function readRaw(raw: string): RawAnswer {
  const split = raw.indexOf("\r\n\r\n");
  const [statusLine = "", ...headerLines] = raw.slice(0, split).split("\r\n");
  const headers = new Map(
    headerLines.map((line) => {
      const colon = line.indexOf(":");
      return [
        line.slice(0, colon).trim().toLowerCase(),
        line.slice(colon + 1).trim(),
      ] as const;
    }),
  );
  let body = raw.slice(split + 4);
  if (headers.get("transfer-encoding") === "chunked") {
    let rest = body;
    body = "";
    for (;;) {
      const lineEnd = rest.indexOf("\r\n");
      const size = Number.parseInt(rest.slice(0, lineEnd), 16);
      if (!(size > 0)) break;
      body += rest.slice(lineEnd + 2, lineEnd + 2 + size);
      rest = rest.slice(lineEnd + 2 + size + 2);
    }
  }
  return {
    status: Number(statusLine.split(" ")[1]),
    contentType: headers.get("content-type") ?? "",
    body,
  };
}

/**
 * Sends one raw HTTP/1.1 GET with this exact target, which fetch would
 * normalize, and reads the answer.
 */
function askRaw(server: Server, target: string): Promise<RawAnswer> {
  const { port } = server.address() as AddressInfo;
  return new Promise((done, fail) => {
    const socket = connect(port, "127.0.0.1");
    let answer = "";
    socket.setEncoding("utf8");
    socket.setTimeout(2000, () => {
      socket.destroy(new Error("no answer in time"));
    });
    socket.on("data", (chunk) => (answer += String(chunk)));
    socket.on("end", () => {
      done(readRaw(answer));
    });
    socket.on("error", fail);
    socket.write(
      `GET ${target} HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n`,
    );
  });
}

test.each([["/other/../?name=Ada"], ["/./?name=Ada"], ["//?name=Ada"]])(
  "the raw target %s is not found, and the server goes on",
  async (target) => {
    const server = greetingServer().listen(0, "127.0.0.1");
    const base = await listening(server);
    const answer = await askRaw(server, target);
    expect(answer.status).toBe(404);
    expect(answer.contentType).toBe("text/plain; charset=utf-8");
    expect(answer.body).toBe("Not found.\n");
    const after = await ask(`${base}/?name=Ada`);
    expect(after.status).toBe(200);
    expect(await after.text()).toBe(pageWith("Hello, Ada!"));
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
