import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Archive = { readonly url: string; readonly sha256: string };

const version = "3.2.0";
const releases = `https://github.com/jdx/arbitre/releases/download/v${version}`;
const fetchTimeoutMs = 60_000;

const digests: Readonly<Record<string, string>> = {
  "darwin-arm64": "0350a73ab4ee32768699dcdf3d0d89c098061762304cc693d5ae707a78a295d8",
  "darwin-x64": "7ecc7a5ddd94ab933d98d04c0f44cbc09497742201720644562634e39223b437",
  "linux-arm64": "3e2674a588bcec47047b0a722b144e0712b04f93f629ad6ee4b0234356c37894",
  "linux-x64": "6773f6aa86ec80d1a613f2b5e27e93ba54100581e36499bdffa4df9325d055f3",
};

export function archiveFor(platform: string, arch: string): Archive {
  const sha256 = digests[`${platform}-${arch}`];
  if (sha256 === undefined) {
    throw new Error(
      `arbitre is pinned for ${Object.keys(digests).join(", ")}, not ${platform}-${arch}. Add the digest of that archive to scripts/arbitre.ts.`,
    );
  }
  const name = `arbitre_${version}_${platform}_${arch === "x64" ? "amd64" : arch}.tar.gz`;
  return { url: `${releases}/${name}`, sha256 };
}

async function downloaded({ url, sha256 }: Archive): Promise<Uint8Array> {
  const response = await fetch(url, { signal: AbortSignal.timeout(fetchTimeoutMs) });
  if (!response.ok) throw new Error(`${url}: answered ${response.status}.`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const found = createHash("sha256").update(bytes).digest("hex");
  if (found !== sha256) {
    throw new Error(`${url}: its SHA-256 is ${found}, not the pinned ${sha256}. Nothing ran.`);
  }
  return bytes;
}

export async function installedArbitre(archive: Archive, cache: string): Promise<string> {
  const folder = join(cache, archive.sha256);
  const program = join(folder, "arbitre");
  if (existsSync(program)) return program;
  const bytes = await downloaded(archive);
  mkdirSync(cache, { recursive: true });
  const fresh = mkdtempSync(`${folder}-`);
  try {
    writeFileSync(join(fresh, "archive.tar.gz"), bytes);
    const { status, error, stderr } = spawnSync("tar", ["-xzf", "archive.tar.gz", "arbitre"], {
      cwd: fresh,
      encoding: "utf8",
    });
    if (status !== 0) throw new Error(`${archive.url}: tar failed. ${error?.message ?? stderr}`);
    mkdirSync(folder, { recursive: true });
    renameSync(join(fresh, "arbitre"), program);
    return program;
  } finally {
    rmSync(fresh, { recursive: true, force: true });
  }
}
