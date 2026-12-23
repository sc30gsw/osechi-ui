# @osechi/dropzone

The file rules of the dropzone of Osechi UI, for Solid 2.0. The component is not here yet: today the package exports the lists of MIME types, the error codes and the types that its `accept`, `onReject` and `onDrop` will use.

## Quickstart

From the repository root, with the Vite+ CLI (`vp`). Without a global `vp`, put `pnpm exec` in front of each command.

```bash
vp install
vp run -r build
```

```ts
import { IMAGE_MIME_TYPE, MIME_TYPES, PDF_MIME_TYPE } from "@osechi/dropzone";

const accept = [...IMAGE_MIME_TYPE, ...PDF_MIME_TYPE, MIME_TYPES.csv];
```
