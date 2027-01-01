export const Cascader = {
  "aria-label": "Place",
  data: [
    {
      value: "asia",
      label: "Asia",
      children: [
        {
          value: "japan",
          label: "Japan",
          children: [
            { value: "tokyo", label: "Tokyo" },
            { value: "kyoto", label: "Kyoto" },
          ],
        },
        { value: "korea", label: "Korea", children: [{ value: "seoul", label: "Seoul" }] },
      ],
    },
    {
      value: "europe",
      label: "Europe",
      children: [
        { value: "paris", label: "Paris" },
        { value: "berlin", label: "Berlin", disabled: true },
      ],
    },
    { value: "moon", label: "The moon" },
  ],
};
