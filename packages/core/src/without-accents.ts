const accents = /(?=\p{M})[\p{Diacritic}\p{Script=Inherited}\p{Script=Arabic}]/gu;

export const withoutAccents = (text: string): string => text.normalize("NFD").replace(accents, "");
