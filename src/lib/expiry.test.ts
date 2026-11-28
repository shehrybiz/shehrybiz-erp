import { describe, expect, it } from "vitest";
import { expiryTone } from "./expiry";

describe("expiryTone", () => {
  it("maps 4-color thresholds", () => {
    expect(expiryTone(-1)).toBe("red");
    expect(expiryTone(0)).toBe("orange");
    expect(expiryTone(3)).toBe("orange");
    expect(expiryTone(4)).toBe("yellow");
    expect(expiryTone(15)).toBe("yellow");
    expect(expiryTone(16)).toBe("green");
  });

  it("returns none for null", () => {
    expect(expiryTone(null)).toBe("none");
  });
});
