#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import { checkerCommand } from "#/scripts/formal/tlc.ts";

process.argv.splice(2, 0, "-Dtla-ts.tlc=1.7.4");
await import(pathToFileURL(checkerCommand).href);
