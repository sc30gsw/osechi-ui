import type { JSX } from "@solidjs/web";
import { formatBytes, formatBytesDefaults, type FormatBytesOptions } from "#/src/format-bytes.ts";
import { defaultsWithoutLook, extend, withDefaults, withProps } from "#/src/parts.ts";

/** @public */
export type FileSizeProps = FormatBytesOptions & {
  /** Bytes, or bits with `unit="bit"`. Without it, or when it is not finite, nothing is written. */
  value?: number;
};

const defaults = defaultsWithoutLook<FileSizeProps>("FileSize")(formatBytesDefaults);

/**
 * Writes a number of bytes as text a person can read, such as `1.45 kB`, with no element around it.
 *
 * @public
 */
export function FileSize(rawProps: FileSizeProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  return <>{props.value !== undefined && formatBytes(props.value, props)}</>;
}

FileSize.extend = extend<FileSizeProps>;
FileSize.withProps = withProps(FileSize);
