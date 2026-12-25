const drawing = (body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160">${body}</svg>`)}`;

const house = (sky: string) =>
  drawing(
    `<rect width="320" height="160" fill="${sky}"/><circle cx="262" cy="42" r="20" fill="#ffd8a8"/><path d="M80 80 160 32 240 80Z" fill="#862e9c"/><path d="M100 80h120v60H100z" fill="#fff4e6"/><path d="M146 100h28v40h-28z" fill="#862e9c"/>`,
  );

export const photo = house("#c5f6fa");

export const eveningPhoto = house("#1c2d5a");

export const broken = "data:image/png;base64,broken";

export const spare = drawing(
  '<rect width="320" height="160" fill="#dee2e6"/><path d="M130 100 155 65 175 90 187 76 205 100Z" fill="#868e96"/>',
);

export const failedEarly = "image-failed-early";
