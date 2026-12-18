import type { ImportGlobFunction } from "vite-plus";

declare global {
  interface ImportMeta {
    glob: ImportGlobFunction;
  }
}
