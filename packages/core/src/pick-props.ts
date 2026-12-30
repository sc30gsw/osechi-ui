import { omit } from "solid-js";

export function pickProps<Props extends object, const Name extends keyof Props>(
  props: Props,
  names: readonly Name[],
): Pick<Props, Name> {
  const picked: readonly PropertyKey[] = names;
  return omit(props, (key) => !picked.includes(key)) as Pick<Props, Name>;
}
