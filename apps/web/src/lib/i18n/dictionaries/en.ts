/**
 * English — the reference dictionary. Every other locale file must implement this exact key
 * shape (TypeScript will error if a key is missing or misspelled), so this file doubles as the
 * contract for adding a new language: copy it, translate every value, leave every key as-is.
 */
export const en = {
  nav: {
    overview: "Overview",
    discovery: "Discovery",
    campaigns: "Campaigns",
    marketplace: "Marketplace",
    brandMonitoring: "Brand Monitoring",
    sentiment: "Sentiment",
    billing: "Billing",
    aiAgent: "AI Agent",
    freeCalculators: "Free Calculators",
    logout: "Log out",
  },
  roleLabel: {
    SUPER_ADMIN: "Super Admin",
    AGENCY: "Agency",
    BRAND: "Brand",
    INFLUENCER: "Influencer",
  },
  auth: {
    loginTitle: "Log in to InfluSetu",
    registerTitle: "Create your InfluSetu account",
    registerSubtitle: "Choose the account type that matches how you'll use InfluSetu — this decides which dashboard and features you get.",
    email: "Email",
    password: "Password",
    name: "Name (optional)",
    accountType: "I am a...",
    accountTypeAgency: "Agency (I manage influencer campaigns for clients)",
    accountTypeBrand: "Brand (I run my own campaigns)",
    accountTypeInfluencer: "Influencer / Creator (I want to find collaborations)",
    loginButton: "Log in",
    registerButton: "Register",
    loggingIn: "Logging in...",
    creatingAccount: "Creating account...",
    noAccount: "Need an account?",
    haveAccount: "Already have an account?",
    signUp: "Sign up",
    logIn: "Log in",
    forgotPassword: "Forgot password?",
    forgotPasswordTitle: "Reset your password",
    forgotPasswordSubtitle: "Enter the email on your account and we'll send you a reset link.",
    forgotPasswordButton: "Send reset link",
    forgotPasswordSending: "Sending...",
    forgotPasswordSent: "If an account with that email exists, a reset link has been sent. Check your inbox.",
    backToLogin: "Back to login",
    resetPasswordTitle: "Choose a new password",
    newPassword: "New password",
    resetPasswordButton: "Update password",
    resetPasswordSaving: "Updating...",
    resetPasswordSuccess: "Password updated — you can now log in with your new password.",
    resetPasswordInvalidLink: "This reset link is invalid or missing a token. Request a new one.",
  },
  dashboard: {
    agencyTitle: "Agency dashboard",
    agencySubtitle: "Everything below is wired to the live API — it runs end to end on mock data with zero external accounts.",
    brandTitle: "Brand dashboard",
    brandSubtitle:
      "Your own campaigns and creator collaborations — this account has its own tenant, the same underlying data model agencies use, just without agency-only billing/credit management.",
    influencerTitle: "Influencer dashboard",
    adminTitle: "Super Admin",
    adminSubtitle: "Platform-wide stats pulled live from the database — not mock numbers.",
  },
  language: {
    label: "Language",
  },
};

export type Dictionary = typeof en;
