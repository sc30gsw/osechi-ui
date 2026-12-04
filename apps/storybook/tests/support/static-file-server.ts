import { directoryServer } from "#/tests/support/static-server.ts";

const [root, port] = process.argv.slice(2);
if (root === undefined || port === undefined || Number.isNaN(Number(port))) {
  throw new Error("static-file-server.ts takes a directory and a port.");
}

directoryServer(root).listen(Number(port), "127.0.0.1");
