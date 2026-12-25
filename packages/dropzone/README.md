# @osechi/dropzone

A dropzone for Osechi UI, for Solid 2.0. It takes files by a drag, a paste or the file dialog, and checks their type, size and number.

## Quickstart

From the repository root, with the Vite+ CLI (`vp`). Without a global `vp`, put `pnpm exec` in front of each command.

```bash
vp install
vp run -r build
```

```tsx
import "@osechi/core/styles.css";
import "@osechi/dropzone/styles.css";
import { Dropzone, IMAGE_MIME_TYPE } from "@osechi/dropzone";

export function Photos(props: { upload: (files: File[]) => void }) {
  return (
    <Dropzone
      accept={IMAGE_MIME_TYPE}
      maxSize={5 * 1024 ** 2}
      onDrop={props.upload}
      onReject={(rejections) => console.log(rejections[0].errors[0].message)}
    >
      <Dropzone.Accept>Drop the images here</Dropzone.Accept>
      <Dropzone.Reject>Only images under 5 MB</Dropzone.Reject>
      <Dropzone.Idle>Drag images here, or press to choose them</Dropzone.Idle>
    </Dropzone>
  );
}
```

`Dropzone.FullScreen` takes the same props but `autoFocus`, and covers the page while files are dragged over it:

```tsx
<Dropzone.FullScreen active={isLoggedIn()} onDrop={upload}>
  Drop the files anywhere
</Dropzone.FullScreen>
```

## Components

The package exports each component below with its props type, such as `DropzoneProps`. Each member a component carries, such as `Dropzone.Accept`, is exported under its own name too, such as `DropzoneAccept`.

- `Dropzone`, with `DropzoneProps`, carries `Dropzone.Accept`, `Dropzone.Reject`, `Dropzone.Idle`, `Dropzone.FullScreen`

## Notes

- While files are dragged, the browser tells their types and number, but not their names or sizes. So `Dropzone.Accept` can show for a file that the drop then rejects. An extension listed alone, as `accept={[".png"]}`, refuses no type during the drag. Give its type, as `accept={{ "image/png": [".png"] }}`, to refuse other types during the drag.
- Call the function of `openRef` right after a press or a key. At another time the browser can refuse to open the dialog, and `onFileDialogOpen` does not run.
- With a `validator`, a drag of files that pass the other rules shows `Dropzone.Idle`, since only the drop can run it.
- A handler given to `onClick`, `onKeyDown` or `onPaste` runs before the `Dropzone`'s own, which does nothing once the event's default is prevented.
- An error that `validator` or `getFilesFromEvent` throws reaches the page as an uncaught error, and no callback runs.
- The content takes no presses unless `enablePointerEvents` is set. A button inside can also take them with `style={{ "pointer-events": "auto" }}`.
