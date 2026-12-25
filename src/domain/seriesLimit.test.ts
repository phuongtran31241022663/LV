import { describe, expect, it } from "vitest";
import { seriesStopDate } from "./seriesLimit";

describe("seriesStopDate (BR-07, FR-EVT-015)", () => {
  it("chuỗi hằng ngày không giới hạn dừng ở ngày bắt đầu + 729 (TC-EVT-014)", () => {
    expect(seriesStopDate({ freq: "daily", interval: 1, endType: "never" }, "2026-12-22")).toBe("2028-12-20");
  });

  it("chuỗi không chạm 730 lần trong tầm quét thì không nêu ngày dừng", () => {
    expect(seriesStopDate({ freq: "yearly", interval: 1, endType: "never" }, "2026-12-22")).toBeNull();
  });
});
