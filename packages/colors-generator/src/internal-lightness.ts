type Lightness = readonly number[];

const grays = [
  0.97, 0.94, 0.89, 0.81, 0.72, 0.63, 0.52, 0.43, 0.34, 0.24,
] as const satisfies Lightness;

const hues = [
  { hue: 25, lightness: [0.97, 0.913, 0.845, 0.769, 0.701, 0.644, 0.591, 0.528, 0.464, 0.4] },
  { hue: 43, lightness: [0.97, 0.93, 0.881, 0.827, 0.778, 0.738, 0.7, 0.646, 0.535, 0.4] },
  { hue: 80, lightness: [0.97, 0.948, 0.921, 0.891, 0.863, 0.841, 0.82, 0.744, 0.589, 0.4] },
  { hue: 130, lightness: [0.97, 0.945, 0.914, 0.88, 0.849, 0.824, 0.8, 0.728, 0.58, 0.4] },
  { hue: 150, lightness: [0.97, 0.906, 0.83, 0.745, 0.669, 0.606, 0.546, 0.498, 0.449, 0.4] },
  { hue: 168, lightness: [0.97, 0.907, 0.831, 0.747, 0.671, 0.608, 0.549, 0.5, 0.45, 0.4] },
  { hue: 227, lightness: [0.97, 0.908, 0.833, 0.75, 0.675, 0.613, 0.555, 0.503, 0.452, 0.4] },
  { hue: 255, lightness: [0.97, 0.909, 0.837, 0.756, 0.683, 0.622, 0.566, 0.511, 0.455, 0.4] },
  { hue: 270, lightness: [0.97, 0.911, 0.841, 0.763, 0.693, 0.634, 0.579, 0.52, 0.46, 0.4] },
  { hue: 292, lightness: [0.97, 0.913, 0.844, 0.768, 0.7, 0.643, 0.59, 0.527, 0.463, 0.4] },
  { hue: 315, lightness: [0.97, 0.914, 0.847, 0.772, 0.705, 0.648, 0.596, 0.531, 0.465, 0.4] },
  { hue: 350, lightness: [0.97, 0.914, 0.847, 0.772, 0.705, 0.649, 0.597, 0.531, 0.465, 0.4] },
] as const satisfies readonly { readonly hue: number; readonly lightness: Lightness }[];

function turnFrom(from: number, to: number): number {
  return (((to - from) % 360) + 360) % 360;
}

export function usualLightnessOf(hue: number | undefined): Lightness {
  if (hue === undefined) return grays;
  const nearestBehind = hues.toSorted(
    (left, right) => turnFrom(left.hue, hue) - turnFrom(right.hue, hue),
  );
  const [behind] = nearestBehind;
  const ahead = nearestBehind.at(-1);
  if (behind === undefined || ahead === undefined) return grays;
  const share = turnFrom(behind.hue, hue) / turnFrom(behind.hue, ahead.hue);
  return behind.lightness.map(
    (value, shade) => value + share * ((ahead.lightness[shade] ?? value) - value),
  );
}
