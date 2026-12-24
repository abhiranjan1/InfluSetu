import { meetsPlan } from "./require-plan.decorator";

describe("meetsPlan", () => {
  it("allows a higher-tier plan to pass a lower requirement", () => {
    expect(meetsPlan("ENTERPRISE", "AGENCY_STARTER")).toBe(true);
    expect(meetsPlan("AGENCY_PROFESSIONAL", "AGENCY_STARTER")).toBe(true);
  });

  it("allows an exact-tier match", () => {
    expect(meetsPlan("AGENCY_PROFESSIONAL", "AGENCY_PROFESSIONAL")).toBe(true);
  });

  it("rejects a lower-tier plan", () => {
    expect(meetsPlan("FREE", "AGENCY_PROFESSIONAL")).toBe(false);
    expect(meetsPlan("AGENCY_STARTER", "ENTERPRISE")).toBe(false);
  });
});
