const icons = 'link[rel*="icon"]';

type HeadPage = {
  readonly icons: () => { rel: string; type: string | null; href: string | null }[];
  readonly add: (rel: string, href: string, parent?: ParentNode) => HTMLLinkElement;
  readonly restore: () => void;
};

export function headPage(): HeadPage {
  const title = document.title;
  const added: HTMLLinkElement[] = [];
  const before = [...document.querySelectorAll<HTMLLinkElement>(icons)];
  for (const icon of before) icon.remove();
  return {
    icons: () =>
      [...document.querySelectorAll<HTMLLinkElement>(icons)].map((icon) => ({
        rel: icon.rel,
        type: icon.getAttribute("type"),
        href: icon.getAttribute("href"),
      })),
    add: (rel, href, parent = document.head) => {
      const link = document.createElement("link");
      link.rel = rel;
      link.href = href;
      parent.append(link);
      added.push(link);
      return link;
    },
    restore: () => {
      for (const link of [...added, ...document.querySelectorAll(icons)]) link.remove();
      document.head.append(...before);
      document.title = title;
    },
  };
}
