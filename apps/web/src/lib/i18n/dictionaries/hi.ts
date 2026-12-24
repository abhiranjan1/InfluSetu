import type { Dictionary } from "./en";

/**
 * Hindi (हिन्दी) — the first fully translated regional language, chosen because it has the
 * largest speaker base among InfluSetu's India-first target market. `satisfies Dictionary`
 * means this file cannot compile if it drifts from the English key shape, so partial or stale
 * translations fail the build instead of silently falling back at runtime.
 */
export const hi = {
  nav: {
    overview: "अवलोकन",
    discovery: "डिस्कवरी",
    campaigns: "कैंपेन",
    marketplace: "मार्केटप्लेस",
    brandMonitoring: "ब्रांड मॉनिटरिंग",
    sentiment: "सेंटिमेंट विश्लेषण",
    billing: "बिलिंग",
    aiAgent: "AI एजेंट",
    freeCalculators: "मुफ़्त कैलकुलेटर",
    logout: "लॉग आउट",
  },
  roleLabel: {
    SUPER_ADMIN: "सुपर एडमिन",
    AGENCY: "एजेंसी",
    BRAND: "ब्रांड",
    INFLUENCER: "इन्फ्लुएंसर",
  },
  auth: {
    loginTitle: "InfluSetu में लॉग इन करें",
    registerTitle: "अपना InfluSetu खाता बनाएं",
    registerSubtitle: "वह खाता प्रकार चुनें जो आपके उपयोग से मेल खाता हो — इससे तय होगा कि आपको कौन-सा डैशबोर्ड और सुविधाएं मिलेंगी।",
    email: "ईमेल",
    password: "पासवर्ड",
    name: "नाम (वैकल्पिक)",
    accountType: "मैं हूं...",
    accountTypeAgency: "एजेंसी (मैं ग्राहकों के लिए इन्फ्लुएंसर कैंपेन चलाता/चलाती हूं)",
    accountTypeBrand: "ब्रांड (मैं अपने खुद के कैंपेन चलाता/चलाती हूं)",
    accountTypeInfluencer: "इन्फ्लुएंसर / क्रिएटर (मैं सहयोग के अवसर ढूंढना चाहता/चाहती हूं)",
    loginButton: "लॉग इन करें",
    registerButton: "रजिस्टर करें",
    loggingIn: "लॉग इन हो रहा है...",
    creatingAccount: "खाता बनाया जा रहा है...",
    noAccount: "खाता नहीं है?",
    haveAccount: "पहले से खाता है?",
    signUp: "साइन अप करें",
    logIn: "लॉग इन करें",
    forgotPassword: "पासवर्ड भूल गए?",
    forgotPasswordTitle: "अपना पासवर्ड रीसेट करें",
    forgotPasswordSubtitle: "अपने खाते का ईमेल दर्ज करें और हम आपको एक रीसेट लिंक भेजेंगे।",
    forgotPasswordButton: "रीसेट लिंक भेजें",
    forgotPasswordSending: "भेजा जा रहा है...",
    forgotPasswordSent: "यदि उस ईमेल से कोई खाता मौजूद है, तो एक रीसेट लिंक भेज दिया गया है। अपना इनबॉक्स देखें।",
    backToLogin: "लॉगिन पर वापस जाएं",
    resetPasswordTitle: "नया पासवर्ड चुनें",
    newPassword: "नया पासवर्ड",
    resetPasswordButton: "पासवर्ड अपडेट करें",
    resetPasswordSaving: "अपडेट हो रहा है...",
    resetPasswordSuccess: "पासवर्ड अपडेट हो गया — अब आप अपने नए पासवर्ड से लॉग इन कर सकते हैं।",
    resetPasswordInvalidLink: "यह रीसेट लिंक अमान्य है या इसमें टोकन नहीं है। एक नया अनुरोध करें।",
  },
  dashboard: {
    agencyTitle: "एजेंसी डैशबोर्ड",
    agencySubtitle: "नीचे सब कुछ लाइव API से जुड़ा है — यह मॉक डेटा पर बिना किसी बाहरी खाते के पूरी तरह काम करता है।",
    brandTitle: "ब्रांड डैशबोर्ड",
    brandSubtitle: "आपके अपने कैंपेन और क्रिएटर सहयोग — इस खाते का अपना टेनेंट है, वही डेटा मॉडल जो एजेंसियां उपयोग करती हैं, बस एजेंसी-विशेष बिलिंग/क्रेडिट प्रबंधन के बिना।",
    influencerTitle: "इन्फ्लुएंसर डैशबोर्ड",
    adminTitle: "सुपर एडमिन",
    adminSubtitle: "डेटाबेस से सीधे लिए गए प्लेटफ़ॉर्म-व्यापी आंकड़े — मॉक नंबर नहीं।",
  },
  language: {
    label: "भाषा",
  },
} satisfies Dictionary;
