import { describe, expect, it } from "vitest";
import { addressAt, linkAddress, splitAddress } from "./link";

const at = (html: string, selector = "a") => {
  const box = document.createElement("div");
  box.innerHTML = html;
  return addressAt(box.querySelector(selector));
};

describe("linkAddress", () => {
  it("montre la forme réelle d'un domaine trompeur", () => {
    expect(linkAddress("https://аpple.com/fr")).toBe("https://xn--pple-43d.com/fr"); // « а » cyrillique
    expect(linkAddress("https://ex\nample.com/a b")).toBe("https://example.com/a%20b");
    expect(linkAddress("https://site.com\\@autre.com")).toBe("https://site.com/@autre.com");
  });
  it("laisse telle quelle une adresse illisible", () => {
    expect(linkAddress(" https:// ")).toBe("https://");
  });
});

describe("addressAt", () => {
  it("donne l'adresse du lien, pas son texte, même depuis un élément à l'intérieur", () => {
    expect(at('<a href="https://autre.com/x"><b>https://banque.fr</b></a>', "b")).toBe("https://autre.com/x");
    expect(at('<a href="mailto:a@b.fr">x</a>')).toBe("mailto:a@b.fr");
  });
  it("ignore les ancres, les vidéos et ce qui ne s'ouvre pas", () => {
    expect(at('<a href="#note">x</a>')).toBeNull();
    expect(at("<a>x</a>")).toBeNull();
    expect(at('<a href="data:image/png;base64,AA">x</a>')).toBeNull();
    expect(at('<div class="flux-video"><a href="https://youtube.com">x</a></div>')).toBeNull();
    expect(at("<p>x</p>", "p")).toBeNull();
  });
});

describe("splitAddress", () => {
  it("isole le domaine", () => {
    expect(splitAddress("https://e.com/")).toEqual({ before: "https://", host: "e.com", after: "" });
    expect(splitAddress("https://e.com:8080/a?u=https://b.fr/@c")).toEqual({ before: "https://", host: "e.com:8080", after: "/a?u=https://b.fr/@c" });
  });
  it("ne prend pas un identifiant pour le domaine", () => {
    expect(splitAddress("https://banque.fr@site.com/x")).toEqual({ before: "https://banque.fr@", host: "site.com", after: "/x" });
  });
  it("montre en entier une adresse sans domaine", () => {
    expect(splitAddress("mailto:a@b.fr")).toEqual({ before: "", host: "", after: "mailto:a@b.fr" });
  });
});
