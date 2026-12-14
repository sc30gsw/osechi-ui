import config from "#/vite.config.ts";
import { projectScopesOf } from "#/scripts/vitest-projects.ts";

process.stdout.write(JSON.stringify(projectScopesOf(config.test?.projects ?? [], process.cwd())));
