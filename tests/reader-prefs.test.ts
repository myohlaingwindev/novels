import { describe, expect, test } from "vitest";
import { readerPrefsScript, readReaderPrefs } from "@/components/reading/reader-prefs";

describe("readReaderPrefs", () => {
  test("uses default and light for missing or unknown values", () => {
    expect(readReaderPrefs(() => null)).toEqual({ fontSize: "default", theme: "light" });
    expect(readReaderPrefs((key) => (key === "novels-font-size" ? "huge" : "blue"))).toEqual({
      fontSize: "default",
      theme: "light",
    });
  });

  test("accepts the stored size and theme", () => {
    expect(
      readReaderPrefs((key) => (key === "novels-font-size" ? "large" : "sepia")),
    ).toEqual({ fontSize: "large", theme: "sepia" });
  });
});

describe("readerPrefsScript", () => {
  function run(stored: Record<string, string>) {
    const dataset: Record<string, string> = {};
    new Function("document", "localStorage", readerPrefsScript)(
      { currentScript: { parentElement: { dataset } } },
      { getItem: (key: string) => stored[key] ?? null },
    );
    return dataset;
  }

  test("applies every saved setting", () => {
    expect(
      run({
        "novels-theme": "dark",
        "novels-font-size": "large",
        "novels-line-spacing": "relaxed",
        "novels-font-face": "sans",
      }),
    ).toEqual({ theme: "dark", font: "large", spacing: "relaxed", face: "sans" });
  });

  test("leaves the server defaults for missing or unknown values", () => {
    expect(run({ "novels-theme": "blue" })).toEqual({});
  });
});
