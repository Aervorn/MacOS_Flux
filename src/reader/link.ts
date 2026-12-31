/** Adresse d'un lien telle qu'elle est ouverte : sans espaces ni retours à la ligne cachés, domaine sous sa forme
 *  réelle (`xn--…` dès qu'il n'est pas écrit en lettres simples). Le clic et l'étiquette passent tous deux par ici. */
export function linkAddress(href: string): string {
  try {
    return new URL(href).href;
  } catch {
    return href.trim();
  }
}

/** Adresse ouverte par un clic sur cet élément d'un article ; `null` : pas un lien, lien interne (`#…`) ou vidéo. */
export function addressAt(target: EventTarget | null): string | null {
  const anchor = target instanceof Element ? target.closest("a") : null;
  if (!anchor || anchor.closest(".flux-video")) return null;
  const address = linkAddress(anchor.getAttribute("href") ?? "");
  return /^(?:https?|mailto):/i.test(address) ? address : null;
}

/** Découpe une adresse autour de son domaine, pour qu'il reste visible quand elle est coupée. */
export function splitAddress(address: string): { before: string; host: string; after: string } {
  // Le domaine suit le dernier « @ » : dans `https://banque.fr@site.com`, c'est site.com
  const m = /^(https?:\/\/(?:[^/?#]*@)?)([^/?#]+)(.*)$/is.exec(address);
  return m ? { before: m[1], host: m[2], after: m[3] === "/" ? "" : m[3] } : { before: "", host: "", after: address };
}
