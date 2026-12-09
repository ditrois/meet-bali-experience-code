import { describe, it, expect } from "vitest";
import { formatIdr, approxUsd, unitLabel, paxLabel } from "~/lib/money";

describe("money", () => {
  it("formats IDR with thousands separators", () => {
    expect(formatIdr(450000)).toBe("Rp 450.000");
    expect(formatIdr(3100000)).toBe("Rp 3.100.000");
    expect(formatIdr(0)).toBe("Rp 0");
  });

  it("estimates USD", () => {
    expect(approxUsd(1600000)).toBe("≈ $100");
    expect(approxUsd(800000)).toBe("≈ $50");
  });

  it("labels price units", () => {
    expect(unitLabel("person")).toBe("per person");
    expect(unitLabel("pax")).toBe("per pax");
    expect(unitLabel("couple")).toBe("per couple");
    expect(unitLabel("unknown")).toBe("per person");
  });

  it("labels the quantity selector by unit", () => {
    expect(paxLabel("couple")).toBe("Couples");
    expect(paxLabel("pax")).toBe("Participants");
    expect(paxLabel("person")).toBe("Guests");
  });
});
