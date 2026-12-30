import { describe, expect, it } from "vitest";
import en from "./en.json";
import fr from "./fr.json";
import serverErrorsFr from "./serverErrors.fr.json";
import serverPatternsFr from "./serverPatterns.fr.json";

const SOURCES = import.meta.glob("../**/*.{js,jsx}", { query: "?raw", import: "default", eager: true });
const SERVER = import.meta.glob("../../../backend/src/main/java/**/*.java", { query: "?raw", import: "default", eager: true });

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

  it("exist for every name that the code uses", () => {
    const names = Object.entries(SOURCES)
      .filter(([file]) => !file.includes(".test."))
      .flatMap(([, code]) => [...code.matchAll(/"([a-z]\w*)\.(\w+)"/gi)])
      .filter(([, group]) => group in en)
      .map(([, group, name]) => `${group}.${name}`);
    expect(names.length).toBeGreaterThan(20);
    expect(names.filter((name) => !(name in english))).toEqual([]);
  });

  it("translate messages that the server still sends", () => {
    const server = Object.values(SERVER).join();
    expect(Object.keys(serverErrorsFr).filter((message) => !server.includes(`"${message}"`))).toEqual([]);
  });

  it("translate sentences with values that the server still sends", () => {
    const server = Object.values(SERVER).join().replaceAll('\\"', "'");
    const gone = Object.keys(serverPatternsFr).filter((pattern) => pattern.replaceAll('"', "'")
      .split(/\{\w+\}|(?= an? \w+ account)|(?<=account) |Confirmed (?=customer)|Declined (?=customer)/)
      .map((part) => part.trim())
      .some((part) => part.length > 2 && !server.includes(part)));
    expect(gone).toEqual([]);
  });

  it("keep the values of the server in French", () => {
    const different = Object.entries(serverPatternsFr)
      .filter(([english, french]) => String(placeholders(english)) !== String(placeholders(french)));
    expect(different).toEqual([]);
  });
});
