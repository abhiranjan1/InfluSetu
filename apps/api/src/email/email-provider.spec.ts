import { MockEmailProvider, createEmailProvider, SmtpEmailProvider } from "./email-provider";

describe("MockEmailProvider", () => {
  it("logs the reset link and reports success", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);
    const provider = new MockEmailProvider();

    const result = await provider.sendPasswordReset({
      to: "creator@example.com",
      resetUrl: "http://localhost:3000/reset-password?token=abc123",
    });

    expect(result.delivered).toBe(true);
    // The preview URL is the actual reset link, so a developer/E2E test can act on it without
    // reading server logs — a real provider must never do this (see email-provider.ts).
    expect(result.previewUrl).toBe("http://localhost:3000/reset-password?token=abc123");
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining("creator@example.com"));
    logSpy.mockRestore();
  });
});

describe("createEmailProvider", () => {
  const originalMode = process.env.EMAIL_PROVIDER_MODE;

  afterEach(() => {
    if (originalMode === undefined) delete process.env.EMAIL_PROVIDER_MODE;
    else process.env.EMAIL_PROVIDER_MODE = originalMode;
  });

  it("defaults to the mock provider when EMAIL_PROVIDER_MODE is unset", () => {
    delete process.env.EMAIL_PROVIDER_MODE;
    expect(createEmailProvider()).toBeInstanceOf(MockEmailProvider);
  });

  it("falls back to mock for any value other than \"smtp\" (e.g. an empty string from an unfilled .env)", () => {
    process.env.EMAIL_PROVIDER_MODE = "";
    expect(createEmailProvider()).toBeInstanceOf(MockEmailProvider);
  });

  it("returns the SMTP provider when EMAIL_PROVIDER_MODE=smtp", () => {
    process.env.EMAIL_PROVIDER_MODE = "smtp";
    expect(createEmailProvider()).toBeInstanceOf(SmtpEmailProvider);
  });
});
