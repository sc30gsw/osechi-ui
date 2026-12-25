const portrait = (wall: string, hair: string, coat: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="${wall}"/><path d="M28 160c4-34 24-50 52-50s48 16 52 50Z" fill="${coat}"/><circle cx="80" cy="70" r="40" fill="${hair}"/><circle cx="80" cy="78" r="29" fill="#ffd8a8"/><circle cx="70" cy="76" r="3" fill="#343a40"/><circle cx="90" cy="76" r="3" fill="#343a40"/><path d="M70 90q10 8 20 0" fill="none" stroke="#343a40" stroke-width="3" stroke-linecap="round"/></svg>`,
  )}`;

export const portraitOfAda = portrait("#c5f6fa", "#862e9c", "#0b7285");

export const portraitOfGrace = portrait("#ffe3e3", "#5c3a21", "#2b8a3e");

export const broken = "data:image/png;base64,broken";

export const failedEarly = "avatar-failed-early";
