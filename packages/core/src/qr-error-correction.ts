import type { BlockLayout } from "#/src/qr-versions.ts";

const fieldPolynomial = 0b1_0001_1101;
const nonZeroElements = 255;

function fieldTables() {
  const powers = new Uint8Array(nonZeroElements);
  const logarithms = new Uint8Array(nonZeroElements + 1);
  let element = 1;
  for (let exponent = 0; exponent < nonZeroElements; exponent += 1) {
    powers[exponent] = element;
    logarithms[element] = exponent;
    element = element < 128 ? element << 1 : (element << 1) ^ fieldPolynomial;
  }
  return { powers, logarithms };
}

type FieldTables = ReturnType<typeof fieldTables>;

function multiply({ powers, logarithms }: FieldTables, left: number, right: number): number {
  if (left === 0 || right === 0) return 0;
  return powers[(logarithms[left] + logarithms[right]) % nonZeroElements];
}

function generatorPolynomial(field: FieldTables, degree: number): Uint8Array {
  let coefficients = new Uint8Array([1]);
  for (let root = 0; root < degree; root += 1) {
    const next = new Uint8Array(coefficients.length + 1);
    for (const [index, coefficient] of coefficients.entries()) {
      next[index] ^= coefficient;
      next[index + 1] ^= multiply(field, coefficient, field.powers[root]);
    }
    coefficients = next;
  }
  return coefficients;
}

function correctionOf(field: FieldTables, data: Uint8Array, generator: Uint8Array): Uint8Array {
  const dividend = new Uint8Array(data.length + generator.length - 1);
  dividend.set(data);
  for (let index = 0; index < data.length; index += 1) {
    const lead = dividend[index];
    for (const [offset, coefficient] of generator.entries()) {
      dividend[index + offset] ^= multiply(field, coefficient, lead);
    }
  }
  return dividend.slice(data.length);
}

function interleaved(blocks: readonly Uint8Array[]): number[] {
  const longest = Math.max(...blocks.map(({ length }) => length));
  return Array.from({ length: longest }, (_, index) =>
    blocks.flatMap((block) => (index < block.length ? [block[index]] : [])),
  ).flat();
}

export function withErrorCorrection(data: Uint8Array, layout: BlockLayout): readonly number[] {
  const field = fieldTables();
  const generator = generatorPolynomial(field, layout.correctionPerBlock);
  let start = 0;
  const blocks = layout.dataPerBlock.map((length) => data.subarray(start, (start += length)));
  return [
    ...interleaved(blocks),
    ...interleaved(blocks.map((block) => correctionOf(field, block, generator))),
  ];
}
