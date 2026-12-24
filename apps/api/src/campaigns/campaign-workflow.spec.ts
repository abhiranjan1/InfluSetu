import { assertValidTransition, CAMPAIGN_TRANSITIONS, CAMPAIGN_CREATOR_TRANSITIONS } from "./campaign-workflow";

describe("campaign workflow", () => {
  it("allows the documented forward path", () => {
    expect(() => assertValidTransition(CAMPAIGN_TRANSITIONS, "DRAFT", "INVITATION_SENT")).not.toThrow();
    expect(() => assertValidTransition(CAMPAIGN_TRANSITIONS, "NEGOTIATION", "CONFIRMED")).not.toThrow();
    expect(() => assertValidTransition(CAMPAIGN_TRANSITIONS, "PUBLISHED", "REPORTED")).not.toThrow();
  });

  it("rejects skipping stages", () => {
    expect(() => assertValidTransition(CAMPAIGN_TRANSITIONS, "DRAFT", "CONFIRMED")).toThrow();
    expect(() => assertValidTransition(CAMPAIGN_TRANSITIONS, "NEGOTIATION", "PUBLISHED")).toThrow();
  });

  it("allows cancellation from any non-terminal state", () => {
    expect(() => assertValidTransition(CAMPAIGN_TRANSITIONS, "DRAFT", "CANCELLED")).not.toThrow();
    expect(() => assertValidTransition(CAMPAIGN_TRANSITIONS, "CONTENT_APPROVED", "CANCELLED")).not.toThrow();
  });

  it("rejects any transition out of a terminal state", () => {
    expect(() => assertValidTransition(CAMPAIGN_TRANSITIONS, "REPORTED", "DRAFT")).toThrow();
    expect(() => assertValidTransition(CAMPAIGN_TRANSITIONS, "CANCELLED", "DRAFT")).toThrow();
  });

  it("allows a same-state no-op update", () => {
    expect(() => assertValidTransition(CAMPAIGN_TRANSITIONS, "NEGOTIATION", "NEGOTIATION")).not.toThrow();
  });

  it("validates the campaign-creator sub-workflow the same way", () => {
    expect(() => assertValidTransition(CAMPAIGN_CREATOR_TRANSITIONS, "INVITED", "NEGOTIATING")).not.toThrow();
    expect(() => assertValidTransition(CAMPAIGN_CREATOR_TRANSITIONS, "INVITED", "PUBLISHED")).toThrow();
    expect(() => assertValidTransition(CAMPAIGN_CREATOR_TRANSITIONS, "CONFIRMED", "DECLINED")).not.toThrow();
  });
});
