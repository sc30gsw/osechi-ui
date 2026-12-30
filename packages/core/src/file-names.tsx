import * as stylex from "@stylexjs/stylex";
import type { FileInputValueProps } from "#/src/file-input-types.ts";
import { filesOf } from "#/src/held-files.ts";
import { compiledClass } from "#/src/part-sources.ts";

const styles = stylex.create({
  names: {
    display: "block",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

export function FileNames(props: FileInputValueProps & { readonly unstyled: boolean | undefined }) {
  const names = () => filesOf(props.value).map((file) => file.name);
  return (
    <span class={props.unstyled ? undefined : compiledClass(styles.names)}>
      {names().join(", ")}
    </span>
  );
}
