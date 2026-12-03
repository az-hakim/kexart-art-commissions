import { describe, expect, it } from "vitest";
import { storedVariantPaths, variantWidths } from "./image-variants";

describe("variantWidths", () => {
  it("caps a large camera photo at 1600 and offers both small copies", () => {
    expect(variantWidths(4000)).toEqual([480, 960, 1600]);
    expect(variantWidths(1800)).toEqual([480, 960, 1600]);
  });

  it("uses 960 as the largest copy when the native image is small", () => {
    expect(variantWidths(1000)).toEqual([480, 960]);
    expect(variantWidths(800)).toEqual([480, 800]);
  });

  it("never upscales", () => {
    expect(variantWidths(960)).toEqual([480, 960]);
    expect(variantWidths(480)).toEqual([480]);
    expect(variantWidths(300)).toEqual([300]);
  });

  it("ignores widths that cannot be rendered", () => {
    expect(variantWidths(0)).toEqual([]);
    expect(variantWidths(-20)).toEqual([]);
    expect(variantWidths(Number.NaN)).toEqual([]);
  });
});

describe("storedVariantPaths", () => {
  it("includes the copy the largest width actually ended up at", () => {
    expect(storedVariantPaths("gallery/lean-sky-1200.webp")).toEqual([
      "gallery/lean-sky-480.webp",
      "gallery/lean-sky-960.webp",
      "gallery/lean-sky-1600.webp",
      "gallery/lean-sky-1200.webp",
    ]);
  });

  it("copes with a 1600 largest copy and names without a width", () => {
    expect(storedVariantPaths("gallery/ember-field-1600.webp")).toHaveLength(3);
    expect(storedVariantPaths("gallery/ember-field.webp")).toEqual(["gallery/ember-field.webp"]);
  });
});
