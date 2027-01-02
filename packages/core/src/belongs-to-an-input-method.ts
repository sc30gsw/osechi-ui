const lateKeyOfAnInputMethod = 229;

export const belongsToAnInputMethod = (event: KeyboardEvent): boolean =>
  event.isComposing || Reflect.get(event, "keyCode") === lateKeyOfAnInputMethod;
