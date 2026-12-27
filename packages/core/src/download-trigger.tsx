import type { JSX } from "@solidjs/web";
import { createSignal, merge, omit, onCleanup, untrack } from "solid-js";
import { ifLoaded, isStillLoading } from "#/src/if-loaded.ts";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import { saveFile } from "#/src/save-file.ts";

/** @public */
export type DownloadTriggerData = string | Blob | (() => string | Blob | Promise<string | Blob>);

/** @public */
export type DownloadTriggerPayload = {
  /** Saves the data as a file. */
  download: () => void;
  /** Whether a `data` function is still at work. Read it in the control's JSX. */
  loading: () => boolean;
};

/** @public */
export type DownloadTriggerProps = {
  /** Renders the control from `download`, the accessor `loading`, and every prop `DownloadTrigger` does not read. It does not run again when `loading` changes, so read `loading()` in its JSX. */
  children: (payload: DownloadTriggerPayload) => JSX.Element;
  /** What the file holds: a text, a `Blob`, a `File`, or a function that gives one, now or later. The function runs at each download, so it can fetch or make the data only when it is asked for. Data still loading when `download` is called saves nothing. */
  data: DownloadTriggerData;
  /** The name the file is saved under. Unless given, a `File` keeps its own name and the browser names anything else. */
  fileName?: string;
  /** The type of the file made from a text, such as `text/csv`. A `Blob` keeps its own. */
  mimeType?: string;
  /** Called once the browser was handed the file, which is before it has saved it. */
  onDownloadComplete?: () => void;
  /** Called with the error when `data` fails or the file cannot be handed to the browser. When `data` is read from a computation that failed, it is Solid's error, with yours as its `cause`. Without `onError` the error is thrown. */
  onError?: (error: unknown) => void;
};

const defaults = defaultsOf<DownloadTriggerProps>("DownloadTrigger")({});

/** @public */
export function DownloadTrigger(rawProps: DownloadTriggerProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const [resolving, setResolving] = createSignal(false);
  const owner = { live: true, busy: false };
  onCleanup(() => {
    owner.live = false;
  });
  const settings = () => ({
    fileName: props.fileName,
    mimeType: props.mimeType,
    onDownloadComplete: props.onDownloadComplete,
    onError: props.onError,
  });
  const download = () => {
    if (!owner.live || owner.busy) return;
    const given = ifLoaded(settings);
    if (given === undefined) return;
    const { fileName, mimeType, onDownloadComplete } = given;
    const fail = (error: unknown) => {
      if (!given.onError) throw error;
      given.onError(error);
    };
    const save = (content: Blob | string) => {
      try {
        saveFile(content, { name: fileName, type: mimeType });
      } catch (error) {
        fail(error);
        return;
      }
      onDownloadComplete?.();
    };
    let read: { data: DownloadTriggerData } | undefined;
    try {
      read = ifLoaded(() => ({ data: props.data }));
    } catch (error) {
      fail(error);
      return;
    }
    if (read === undefined) return;
    const { data } = read;
    if (typeof data !== "function") {
      save(data);
      return;
    }
    owner.busy = true;
    setResolving(true);
    void Promise.resolve()
      .then(data)
      .then(save, (error: unknown) => {
        if (!isStillLoading(error)) fail(error);
      })
      .finally(() => {
        owner.busy = false;
        setResolving(false);
      });
  };
  const payload = merge(
    { download, loading: resolving },
    omit(props, "children", "data", "fileName", "mimeType", "onDownloadComplete", "onError"),
  );
  const control = () => {
    const render = props.children;
    return untrack(() => render(payload));
  };
  return <>{control()}</>;
}

DownloadTrigger.extend = extend<DownloadTriggerProps>;
DownloadTrigger.withProps = withProps(DownloadTrigger);
