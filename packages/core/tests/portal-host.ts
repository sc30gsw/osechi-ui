export function portalHost(): HTMLElement {
  const host = document.createElement("div");
  const shared = document.createElement("div");
  shared.setAttribute("data-osechi-shared-portal-node", "true");
  host.append(shared);
  document.body.append(host);
  return host;
}
