import { describe, it, expect } from "vitest";
import {
  getLocale,
  pick,
  pickList,
  makeT,
  isLocale,
  localePath,
  basePath,
  switchLocalePath,
} from "~/lib/i18n";

function req(path: string) {
  return new Request("https://x" + path);
}

describe("i18n", () => {
  it("detects locale from the URL path, defaulting to English", () => {
    expect(getLocale(req("/"))).toBe("en");
    expect(getLocale(req("/tour/x"))).toBe("en");
    expect(getLocale(req("/id"))).toBe("id");
    expect(getLocale(req("/id/tour/x"))).toBe("id");
    expect(getLocale(req("/identity"))).toBe("en"); // not the /id prefix
  });

  it("builds locale-prefixed paths", () => {
    expect(localePath("en", "/tour/x")).toBe("/tour/x");
    expect(localePath("id", "/tour/x")).toBe("/id/tour/x");
    expect(localePath("en", "/")).toBe("/");
    expect(localePath("id", "/")).toBe("/id");
  });

  it("strips the /id prefix to the canonical base path", () => {
    expect(basePath("/id/tour/x")).toBe("/tour/x");
    expect(basePath("/id")).toBe("/");
    expect(basePath("/tour/x")).toBe("/tour/x");
  });

  it("switches a path between locales", () => {
    expect(switchLocalePath("/tour/x", "", "id")).toBe("/id/tour/x");
    expect(switchLocalePath("/id/tour/x", "", "en")).toBe("/tour/x");
    expect(switchLocalePath("/id", "", "en")).toBe("/");
  });

  it("validates locales", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("id")).toBe(true);
    expect(isLocale("xx")).toBe(false);
    expect(isLocale(null)).toBe(false);
  });

  it("picks localized strings with English fallback", () => {
    expect(pick("Hello", "Halo", "id")).toBe("Halo");
    expect(pick("Hello", "Halo", "en")).toBe("Hello");
    expect(pick("Hello", null, "id")).toBe("Hello"); // fallback
    expect(pick("Hello", "  ", "id")).toBe("Hello"); // blank fallback
  });

  it("picks localized JSON lists with fallback", () => {
    expect(pickList('["a"]', '["b"]', "id")).toBe('["b"]');
    expect(pickList('["a"]', null, "id")).toBe('["a"]');
    expect(pickList('["a"]', "[]", "id")).toBe('["a"]'); // empty array → fallback
  });

  it("translates UI keys per locale and echoes unknown keys", () => {
    const en = makeT("en");
    const id = makeT("id");
    expect(en("tour.overview")).toBe("Overview");
    expect(id("tour.overview")).toBe("Ringkasan");
    expect(en("nonexistent.key")).toBe("nonexistent.key");
  });

});
