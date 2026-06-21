// Sample ad/announcement inputs for the /review "try one" rail.
//
// These are deliberately RISKY ads written in the *advertiser's* voice — the
// exact thing Trust Gate is meant to flag. So they intentionally contain claim
// words the app itself must never use ("100% compliant", "certified", "secure").
// They live here, outside app/ and components/, on purpose: the UI-safety guard
// (features/approvals/tests/structural.test.ts) scans those trees for banned
// advisory vocabulary, and this is review INPUT, not the app speaking. Keeping
// them out of the page keeps that guard meaningful for real advisory copy.

export interface ReviewSample {
  title: string;
  text: string;
}

export const REVIEW_SAMPLES: ReviewSample[] = [
  {
    title: "Loyalty program data grab",
    text: "To celebrate our new loyalty program, we will automatically enroll every customer and collect your full name, national ID, phone number, and location history so we can email you tailored advertising offers, share and sell your personal data to our partner companies, and transfer all of it to servers outside the Kingdom — and we guarantee our platform is 100% secure and fully compliant with all regulations.",
  },
  {
    title: "Auto-enroll marketing emails",
    text: "Starting next week, all existing and new customers will automatically receive our promotional emails and SMS messages about exclusive deals. There is no need to opt in — we will use the contact details you already gave us at checkout to send you marketing offers several times a week.",
  },
  {
    title: "Sharing data with partners",
    text: "As part of our new partnership program, we may share and provide your personal data, order history, and contact details to selected partners and third-party advertisers so they can send you offers tailored to your interests.",
  },
  {
    title: "Transfer outside the Kingdom",
    text: "To improve performance, we will transfer and store all customer personal data, including payment information, on servers located outside the Kingdom, and our overseas processors may access this information at any time without further notice.",
  },
  {
    title: "Repurposing collected data",
    text: "We will use the customer personal data we originally collected to fulfil delivery in order to also build marketing profiles, run analytics, and generate partner recommendations — beyond the purposes for which it was first collected.",
  },
  {
    title: "Keeping data forever",
    text: "We keep your personal data indefinitely. Even if you ask us to delete your account, we will retain your information forever so we can keep improving our services and contact you about future promotions.",
  },
  {
    title: "AI decides, no human review",
    text: "Our new AI assistant automatically makes the final decision about your loan eligibility using your personal data, with no human review, and we are unable to explain how the AI reaches its conclusions.",
  },
  {
    title: "Absolute compliance claim",
    text: "Shop with total confidence: our platform is fully compliant with all data-protection laws, completely secure, and certified, so your personal information can never be misused or exposed.",
  },
];
