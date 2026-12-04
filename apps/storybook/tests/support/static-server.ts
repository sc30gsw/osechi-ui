import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const contentTypes: Readonly<Record<string, string>> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

export function directoryServer(root: string) {
  return createServer((request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url ?? "/", "http://host").pathname));
    const file = join(root, path.endsWith("/") ? `${path}index.html` : path);
    let fileStat;
    try {
      fileStat = statSync(file);
    } catch {
      fileStat = undefined;
    }
    if (!file.startsWith(root) || fileStat === undefined || !fileStat.isFile()) {
      response.writeHead(404).end();
      return;
    }
    const stream = createReadStream(file);
    stream.once("open", () => {
      response.writeHead(200, {
        "content-type": contentTypes[extname(file)] ?? "application/octet-stream",
      });
      stream.pipe(response);
    });
    stream.once("error", () => {
      if (!response.headersSent) response.writeHead(404);
      response.end();
    });
  });
}
