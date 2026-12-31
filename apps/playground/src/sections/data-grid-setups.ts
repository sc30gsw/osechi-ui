export type Part = { id: string; name: string; stock: number; price: number };

export const dataGridNames = {
  size: "Records",
  receive: "Receive one Part 3",
  reverse: "Reverse the order",
  toggleTwice: "Toggle Part 1 twice",
  drawn: "Cells drawn",
  selected: "Selected",
} as const;

export const sizes = ["5", "1000"] as const;

export function partsOf(count: number): Part[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `part-${index + 1}`,
    name: `Part ${index + 1}`,
    stock: (index * 7) % 40,
    price: 100 + ((index * 37) % 900),
  }));
}
