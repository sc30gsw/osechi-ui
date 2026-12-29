import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { archiveFor, installedArbitre } from "#/scripts/arbitre.ts";

let folder: string;
let cache: string;
let url: string;
let requests: number;
let refused: number;
let bytes: Buffer;
let stop: () => Promise<void>;

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "arbitre-test-"));
  cache = join(folder, "cache");
  writeFileSync(join(folder, "arbitre"), "the program");
  spawnSync("tar", ["-czf", "archive.tar.gz", "arbitre"], { cwd: folder });
  bytes = readFileSync(join(folder, "archive.tar.gz"));
  requests = 0;
  refused = 0;
  const server = createServer((_, response) => {
    requests += 1;
    response.statusCode = requests > refused ? 200 : 503;
    response.end(bytes);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("The server has no port.");
  url = `http://127.0.0.1:${address.port}/arbitre.tar.gz`;
  stop = async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  };
});

afterEach(async () => {
  await stop();
  rmSync(folder, { recursive: true, force: true });
});

const digestOf = (content: Buffer) => createHash("sha256").update(content).digest("hex");

test("an archive with the pinned digest is unpacked once and then taken from the cache", async () => {
  const archive = { url, sha256: digestOf(bytes) };

  const program = await installedArbitre(archive, cache);

  expect(readFileSync(program, "utf8")).toBe("the program");
  expect(await installedArbitre(archive, cache)).toBe(program);
  expect(requests).toBe(1);
  expect(readdirSync(cache)).toEqual([archive.sha256]);
});

test("a download that fails once is asked for again", async () => {
  refused = 1;

  const program = await installedArbitre({ url, sha256: digestOf(bytes) }, cache);

  expect(readFileSync(program, "utf8")).toBe("the program");
  expect(requests).toBe(2);
});

test("an archive with another digest is refused before anything is written", async () => {
  const sha256 = digestOf(Buffer.from("another archive"));

  await expect(installedArbitre({ url, sha256 }, cache)).rejects.toThrow(
    `${url}: its SHA-256 is ${digestOf(bytes)}, not the pinned ${sha256}. Nothing ran.`,
  );
  expect(existsSync(cache)).toBe(false);
});

test("a machine with no pinned archive is told which machines have one", () => {
  expect(() => archiveFor("win32", "x64")).toThrow(
    "arbitre is pinned for darwin-arm64, darwin-x64, linux-arm64, linux-x64, not win32-x64.",
  );
});
