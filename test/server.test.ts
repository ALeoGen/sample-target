import { once } from "node:events";
import { runInNewContext } from "node:vm";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterEach, expect, test } from "vitest";
import { greetingServer, skyScript, start } from "../src/server.ts";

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

/** The page's look: its heading on a night sky with a moon, stars and hills. */
const style = [
  "body{margin:0;min-height:100vh;display:grid;place-items:center;",
  "font-family:system-ui,sans-serif;background-color:#141836;",
  "background-image:",
  "radial-gradient(circle at 12% 18%,#fff 0 1.5px,transparent 2.5px),",
  "radial-gradient(circle at 35% 9%,#fff 0 1px,transparent 2px),",
  "radial-gradient(circle at 58% 30%,#fff 0 1.5px,transparent 2.5px),",
  "radial-gradient(circle at 90% 45%,#fff 0 1px,transparent 2px),",
  "radial-gradient(circle at 24% 40%,#fff 0 1px,transparent 2px),",
  "radial-gradient(ellipse 70% 30% at 20% 100%,#1f4d3a 0 99%,transparent 100%),",
  "radial-gradient(ellipse 80% 35% at 85% 100%,#2b6b4f 0 99%,transparent 100%),",
  "linear-gradient(#0b0e2a,#3a2f6b 60%,#c0587e);",
  "background-attachment:fixed}",
  "#moon{position:fixed;left:78%;top:22%;width:12vmin;height:12vmin;",
  "margin:-6vmin 0 0 -6vmin;border-radius:50%;",
  "background:radial-gradient(circle at 40% 40%,#fff6d5,#ffe9a0 70%);",
  "box-shadow:0 0 6vmin 2vmin rgba(255,233,160,.35);",
  "transition:transform .25s ease-out}",
  "h1{position:relative;color:#fff;background:rgba(0,0,0,.55);padding:.5em 1em;border-radius:.4em}",
  "form{position:relative;color:#fff;background:rgba(0,0,0,.55);padding:.5em 1em;border-radius:.4em}",
].join("");

/** The field Sam types a name in, with Greet and Reset beside it. */
const nameForm =
  '<form action="/" method="get"><label>What\'s your name? <input name="name" autocomplete="off"></label> <button>Greet</button> <button type="reset">Reset</button></form>';

const page = (body: string) =>
  [
    "<!doctype html>",
    '<html lang="en">',
    `<head><meta charset="utf-8"><title>Greeting</title><style>${style}</style></head>`,
    `<body><div id="moon"></div>${body}${nameForm}<script>${skyScript}</script></body>`,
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
  expect(text).not.toContain("prompt(");
});

test.each(["/?name=Ada", "/"])(
  "%s has an empty, editable name field with Reset beside it",
  async (path) => {
    const text = await pageAt(path);
    expect(text).toContain(
      '<form action="/" method="get"><label>What\'s your name? <input name="name" autocomplete="off"></label> <button>Greet</button> <button type="reset">Reset</button></form>',
    );
    expect(text).not.toContain("value=");
    expect(text).not.toContain("disabled");
    expect(text).not.toContain("readonly");
  },
);

test("the page has a background image of its own, fetched from nowhere", async () => {
  const text = await pageAt("/?name=Sam");
  expect(text).toContain("background-image:radial-gradient(");
  expect(text).not.toContain("url(");
});

/**
 * Runs the sky's script in a window of 1000 by 500, moves the pointer
 * through `points` in turn, and gives the moon's transform after each move.
 */
function movePointer(...points: [number, number][]) {
  const listeners: [unknown, (event: unknown) => void][] = [];
  const moon = { style: { transform: "" } };
  const body = { style: { backgroundPosition: "" } };
  runInNewContext(skyScript, {
    innerWidth: 1000,
    innerHeight: 500,
    addEventListener: (type: unknown, listener: (event: unknown) => void) => {
      listeners.push([type, listener]);
    },
    document: {
      body,
      getElementById: (id: unknown) => (id === "moon" ? moon : null),
    },
  });
  const moves = points.map(([x, y]) => {
    for (const [, listener] of listeners) listener({ clientX: x, clientY: y });
    return moon.style.transform;
  });
  return {
    events: listeners.map(([type]) => type),
    moves,
    sky: body.style.backgroundPosition,
  };
}

test("the sky follows the pointer as it moves", () => {
  expect(movePointer([0, 0]).events).toEqual(["pointermove"]);
});

test.each([
  [0, 0, "12px 12px"],
  [250, 0, "6px 12px"],
  [1000, 500, "-12px -12px"],
])("with the pointer at %i,%i the stars drift to %s", (x, y, stars) => {
  expect(movePointer([x, y]).sky).toBe(
    [stars, stars, stars, stars, stars, "0 0", "0 0", "0 0"].join(","),
  );
});

test.each([
  [[[0, 0]], ["translate(0px, 0px)"]],
  [[[780, 210]], ["translate(0px, -60px)"]],
  [[[700, 50]], ["translate(48px, 36px)"]],
  [[[780, 110]], ["translate(-160px, 0px)"]],
  [
    [
      [680, 110],
      [780, 110],
    ],
    ["translate(60px, 0px)", "translate(160px, 0px)"],
  ],
  [
    [
      [680, 110],
      [700, 110],
    ],
    ["translate(60px, 0px)", "translate(80px, 0px)"],
  ],
  [
    [
      [680, 110],
      [780, 110],
      [700, 110],
    ],
    ["translate(60px, 0px)", "translate(160px, 0px)", "translate(160px, 0px)"],
  ],
  [
    [
      [680, 110],
      [620, 110],
    ],
    ["translate(60px, 0px)", "translate(0px, 0px)"],
  ],
  [
    [
      [680, 110],
      [780, 110],
      [900, 110],
      [940, 110],
    ],
    [
      "translate(60px, 0px)",
      "translate(160px, 0px)",
      "translate(280px, 0px)",
      "translate(320px, 0px)",
    ],
  ],
  [
    [
      [680, 110],
      [780, 110],
      [860, 250],
    ],
    ["translate(60px, 0px)", "translate(160px, 0px)", "translate(160px, 0px)"],
  ],
  [
    [
      [680, 110],
      [780, 110],
      [600, 110],
    ],
    ["translate(60px, 0px)", "translate(160px, 0px)", "translate(0px, 0px)"],
  ],
  [
    [
      [680, 110],
      [780, 110],
      [1200, 110],
    ],
    ["translate(60px, 0px)", "translate(160px, 0px)", "translate(0px, 0px)"],
  ],
] as [[number, number][], string[]][])(
  "with the pointer moving through %j the moon moves by %j",
  (points, moves) => {
    expect(movePointer(...points).moves).toEqual(moves);
  },
);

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
  "%s greets a stranger on the page, with no pop-up",
  async (path) => {
    const text = await pageAt(path);
    expect(text).toBe(page("<h1>Hello, stranger!</h1>"));
    expect(text).not.toContain("prompt(");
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
