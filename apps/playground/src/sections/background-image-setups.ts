const house = (sky: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160">${sky}<circle cx="262" cy="42" r="20" fill="rgb(255, 216, 168)"/><path d="M80 80 160 32 240 80Z" fill="rgb(134, 46, 156)"/><path d="M100 80h120v60H100z" fill="rgb(255, 244, 230)"/><path d="M146 100h28v40h-28z" fill="rgb(134, 46, 156)"/></svg>`;

export const clearSky = `data:image/svg+xml,${encodeURIComponent(house(""))}`;

export const eveningSky = `data:image/svg+xml,${house('<rect width="320" height="160" fill="rgb(28, 45, 90)"/>')}`;

export const skyForBg = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(house(""))}") center / cover`;
