import { describe, expect, it } from "vitest";
import { variantWidths } from "./image-variants";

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
