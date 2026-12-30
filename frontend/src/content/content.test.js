import { describe, expect, it } from "vitest";
import en from "./en.json";
import fr from "./fr.json";

function texts(content, path = "") {
  return Object.entries(content).flatMap(([key, value]) => (
    typeof value === "string" ? [[path + key, value]] : texts(value, `${path}${key}.`)
  ));
}

const placeholders = (text) => (text.match(/\{\w+\}/g) || []).sort();

describe("site texts", () => {
  const english = Object.fromEntries(texts(en));
  const french = Object.fromEntries(texts(fr));

  it("exist in both languages, in the same order", () => {
    expect(Object.keys(french)).toEqual(Object.keys(english));
  });

  it("are never empty", () => {
    const empty = [...Object.entries(english), ...Object.entries(french)].filter(([, text]) => !text.trim());
    expect(empty).toEqual([]);
  });

  it("keep the same placeholders", () => {
    const different = Object.keys(english)
      .filter((key) => String(placeholders(english[key])) !== String(placeholders(french[key] || "")));
    expect(different).toEqual([]);
  });
});
