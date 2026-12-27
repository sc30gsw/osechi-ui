import type { ImportGlobFunction } from "vite-plus/types/importGlob.d.ts";

declare global {
  interface ImportMetaEnv {
    readonly OSECHI_PROPERTY_RUNS?: string;
    readonly OSECHI_PROPERTY_SEED?: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
    glob: ImportGlobFunction;
  }
}
