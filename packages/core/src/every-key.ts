type EveryKey<Props, Keys extends readonly PropertyKey[]> = [
  Exclude<keyof Props, Keys[number]>,
] extends [never]
  ? unknown
  : { readonly missing: Exclude<keyof Props, Keys[number]> };

export function everyKeyOf<Props>() {
  return <const Keys extends readonly (keyof Props)[]>(keys: Keys & EveryKey<Props, Keys>): Keys =>
    keys;
}
