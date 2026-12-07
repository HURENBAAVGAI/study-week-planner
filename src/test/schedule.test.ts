import { describe, it, expect } from "vitest";
import { classStatus } from "@/lib/schedule";

describe("classStatus", () => {
  it("during Monday period 1 shows F.ITM204 as current", () => {
    const r = classStatus(new Date(2026, 11, 7, 8, 30));
    expect(r.current?.code).toBe("F.ITM204");
    expect(r.next?.code).toBe("S.ESM201");
  });
  it("Friday evening: next class is Monday period 1", () => {
    const r = classStatus(new Date(2026, 11, 11, 20, 0));
    expect(r.current).toBeNull();
    expect(r.next?.start.getDate()).toBe(14);
    expect(r.next?.start.getHours()).toBe(8);
  });
});
