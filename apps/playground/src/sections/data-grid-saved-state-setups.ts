export const dataGridSavedStateId = "grid-that-remembers";

export const dataGridSavedStateNames = {
  forget: "Forget what was kept",
  search: "Find a teapot",
} as const;

export const teapotsKey = "playground-teapots";

export type Teapot = {
  readonly id: string;
  readonly glaze: string;
  readonly kiln: string;
  readonly made: number;
};

export const teapots: readonly Teapot[] = [
  { id: "t1", glaze: "Celadon", kiln: "Arita", made: 1890 },
  { id: "t2", glaze: "Iron", kiln: "Mashiko", made: 1955 },
  { id: "t3", glaze: "Ash", kiln: "Shigaraki", made: 1720 },
  { id: "t4", glaze: "Salt", kiln: "Tokoname", made: 1901 },
  { id: "t5", glaze: "Cobalt", kiln: "Arita", made: 1840 },
  { id: "t6", glaze: "Iron", kiln: "Bizen", made: 1688 },
];
