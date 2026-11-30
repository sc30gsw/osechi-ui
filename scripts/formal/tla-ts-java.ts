import { spawnSync } from "node:child_process";
import { tlaTsCli } from "#/scripts/formal/paths.ts";

const xmlExporter = "tla2sany.xml.XMLExporter";
const cdata = /<!\[CDATA\[([\s\S]*?)]]>/g;

export function withoutCdata(xml: string): string {
  return xml.replaceAll(cdata, (_, text: string) =>
    text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;"),
  );
}

if (import.meta.main) {
  const exports = process.argv.includes(xmlExporter);
  const run = spawnSync(process.execPath, [tlaTsCli, ...process.argv.slice(2)], {
    encoding: "utf8",
    maxBuffer: Number.POSITIVE_INFINITY,
    stdio: ["inherit", exports ? "pipe" : "inherit", "inherit"],
  });
  if (run.error !== undefined) throw run.error;
  if (run.stdout !== null) process.stdout.write(withoutCdata(run.stdout));
  process.exitCode = run.status ?? 1;
}
