import type { Message } from './i18n'

/** Authored, route-scoped interface copy. Source-controlled identifiers and publisher records stay original. */
export const releaseTranslations: Readonly<Record<string, string>> = {
  "THE DRISHTI CHANGELOG": "दृष्टिको संस्करण परिवर्तन विवरण",
  "Built in the open.": "खुला रूपमा निर्माण।",
  "Improved over time.": "समयसँगै सुधार।",
  "A clear record of what changes in Drishti: new public data, sharper tools, and a more useful view of Nepal.": "दृष्टिमा भएका परिवर्तनको स्पष्ट अभिलेख: नयाँ सार्वजनिक तथ्याङ्क, अझ प्रभावकारी उपकरण र नेपाललाई हेर्ने थप उपयोगी दृष्टिकोण।",
  "View on GitHub": "GitHub मा हेर्नुहोस्",
  "GitHub releases": "GitHub का संस्करणहरू",
  "How we source data": "हामी तथ्याङ्क कसरी लिन्छौँ",
  "Version history": "संस्करण इतिहास",
  "CHANGE HISTORY": "परिवर्तन इतिहास",
  "Release catalog": "संस्करण सूची",
  "Every published version, newest first, rendered live from GitHub. Pick a version in the catalog to jump straight to it.": "GitHub बाट प्रत्यक्ष ल्याइएका सबै प्रकाशित संस्करण, नवीनतम पहिले। सीधै हेर्न सूचीबाट संस्करण छान्नुहोस्।",
  "GitHub could not be reached just now. Release notes will appear once the API responds.": "अहिले GitHub मा सम्पर्क हुन सकेन। API ले जवाफ दिएपछि संस्करण विवरण देखिनेछ।",
  "Have feedback or a data correction?": "सुझाव वा तथ्याङ्कमा सुधार छ?",
  "Drishti is open source. Report a problem, request a dataset, or read the full history on GitHub.": "दृष्टि खुला स्रोत हो। समस्या रिपोर्ट गर्नुहोस्, तथ्याङ्क सङ्ग्रह अनुरोध गर्नुहोस् वा पूरा इतिहास GitHub मा पढ्नुहोस्।",
  "All GitHub Releases": "GitHub का सबै संस्करण",
  "Open an Issue": "समस्या दर्ता गर्नुहोस्",
  "No release notes are available yet": "अहिलेसम्म संस्करण विवरण उपलब्ध छैन",
  "Published versions will appear here automatically after GitHub releases are created.": "GitHub मा संस्करण सिर्जना भएपछि प्रकाशित संस्करणहरू यहाँ आफैँ देखिनेछन्।",
  "Set NEXT_PUBLIC_GITHUB_REPOSITORY to connect this catalog to the project releases.": "यो सूची परियोजनाका संस्करणसँग जोड्न NEXT_PUBLIC_GITHUB_REPOSITORY सेट गर्नुहोस्।",
  "Create the first GitHub release": "GitHub मा पहिलो संस्करण सिर्जना गर्नुहोस्",
  "No release notes were added for this version.": "यस संस्करणका लागि कुनै विवरण थपिएको छैन।",
  "Latest": "नवीनतम",
  "Running now": "हाल चलिरहेको",
  "Pre-release": "पूर्व-प्रकाशन",
  "View {version} on GitHub": "GitHub मा {version} हेर्नुहोस्",
  "Downloads": "डाउनलोडहरू",
  "Released by": "प्रकाशक",
  "Versions": "संस्करणहरू",
  "{count} total": "जम्मा {count}",
  "Jump to a release": "संस्करणमा सीधै जानुहोस्",
  "Current": "हालको",
  "In this build": "यस निर्माणमा",
  "Release versions": "प्रकाशित संस्करणहरू",
  "NEPAL · OPEN DATA": "नेपाल · खुला तथ्याङ्क",
}

export function releaseMessage(en: string): Message {
  return { en, ne: Object.prototype.hasOwnProperty.call(releaseTranslations, en) ? releaseTranslations[en]! : en }
}
