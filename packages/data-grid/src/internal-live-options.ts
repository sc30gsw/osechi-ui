type OptionSource = () => object | undefined;

function given(source: OptionSource, key: PropertyKey): unknown {
  const options = source();
  return options === undefined ? undefined : Reflect.get(options, key);
}

export function liveOptions<Options extends object>(
  defaults: Options,
  sources: readonly OptionSource[],
): Options {
  return new Proxy(defaults, {
    get: (target, key) => {
      for (const source of sources) {
        const value = given(source, key);
        if (value !== undefined) return value;
      }
      return Reflect.get(target, key);
    },
  });
}
