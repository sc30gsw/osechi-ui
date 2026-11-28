import { spawnSync } from "node:child_process";
import { withoutCdata } from "#/scripts/formal/chart.ts";
import { tlaTsCli } from "#/scripts/formal/run.ts";

const xmlExporter = "tla2sany.xml.XMLExporter";
const exports = process.argv.includes(xmlExporter);
const run = spawnSync(process.execPath, [tlaTsCli, ...process.argv.slice(2)], {
  encoding: "utf8",
  maxBuffer: Number.POSITIVE_INFINITY,
  stdio: ["inherit", exports ? "pipe" : "inherit", "inherit"],
});
if (run.error !== undefined) throw run.error;
if (run.stdout !== null) process.stdout.write(withoutCdata(run.stdout));
process.exitCode = run.status ?? 1;
