import type { ImportGlobFunction } from "vite-plus/types/importGlob.d.ts";

declare global {
  interface ImportMetaEnv {
    readonly OSECHI_PROPERTY_RUNS?: string;
    readonly OSECHI_PROPERTY_SEED?: string;
    readonly OSECHI_PLAYED_STORIES?: string;
    readonly OSECHI_UNREACHED_COMPONENTS?: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
    glob: ImportGlobFunction;
  }
}
