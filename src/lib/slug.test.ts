import { describe, expect, it } from "vitest";
import { slugify, uniqueSlug } from "./slug";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Quiet Presence")).toBe("quiet-presence");
  });

  it("strips punctuation and collapses separators", () => {
    expect(slugify("  Fragment No. 7 — Study!  ")).toBe("fragment-no-7-study");
  });

  it("removes apostrophes instead of turning them into hyphens", () => {
    expect(slugify("Israt's Portrait")).toBe("israts-portrait");
    expect(slugify("Israt’s Portrait")).toBe("israts-portrait");
  });

  it("strips accents", () => {
    expect(slugify("Café Núñez")).toBe("cafe-nunez");
  });

  it("returns an empty string when there is nothing usable", () => {
    expect(slugify("!!!")).toBe("");
  });

  it("caps length at 80 characters", () => {
    expect(slugify("a".repeat(200))).toHaveLength(80);
  });
});

describe("uniqueSlug", () => {
  it("returns the base slug when free", () => {
    expect(uniqueSlug("Quiet Presence", [])).toBe("quiet-presence");
  });

  it("appends an incrementing suffix when taken", () => {
    expect(uniqueSlug("Quiet Presence", ["quiet-presence"])).toBe("quiet-presence-2");
    expect(uniqueSlug("Quiet Presence", ["quiet-presence", "quiet-presence-2"])).toBe(
      "quiet-presence-3",
    );
  });

  it("compares case-insensitively", () => {
    expect(uniqueSlug("Quiet Presence", ["Quiet-Presence"])).toBe("quiet-presence-2");
  });

  it("falls back to untitled", () => {
    expect(uniqueSlug("***", [])).toBe("untitled");
    expect(uniqueSlug("***", ["untitled"])).toBe("untitled-2");
  });
});
