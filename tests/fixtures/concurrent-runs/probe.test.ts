import { renameSync, writeFileSync } from "node:fs";
import { inject, test } from "vite-plus/test";

test("reports the playground this run serves, and holds the run open when asked", async () => {
  const url = inject("playgroundUrl");
  const response = await fetch(url);
  const report = String(process.env.PROBE_REPORT);
  writeFileSync(`${report}.writing`, JSON.stringify({ url, ok: response.ok }));
  renameSync(`${report}.writing`, report);
  if (process.env.PROBE_HOLDS === "yes") await new Promise(() => undefined);
});
