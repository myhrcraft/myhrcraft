interface Text {
  en: string;
  bn: string;
}

export const HEALTH_CHECK = {
  answers: [
    { value: "yes", en: "Yes", bn: "হ্যাঁ", points: 10 },
    { value: "partly", en: "Partly", bn: "আংশিক", points: 5 },
    { value: "no", en: "No", bn: "না", points: 0 },
  ],
  questions: [
    { q: { en: "Does every employee have a signed appointment letter?", bn: "প্রত্যেক কর্মীর কি স্বাক্ষরিত নিয়োগপত্র আছে?" }, area: { en: "Appointment letters", bn: "নিয়োগপত্র" } },
    { q: { en: "Do you have a written HR policy manual that managers follow?", bn: "ম্যানেজাররা মেনে চলেন এমন লিখিত HR পলিসি ম্যানুয়াল আছে কি?" }, area: { en: "HR policy manual", bn: "HR পলিসি ম্যানুয়াল" } },
    { q: { en: "Has someone checked your policies against the latest labour law in the past year?", bn: "গত এক বছরে সর্বশেষ শ্রম আইনের সঙ্গে আপনার নীতিগুলো মিলিয়ে দেখা হয়েছে কি?" }, area: { en: "Labour law compliance", bn: "শ্রম আইন কমপ্লায়েন্স" } },
    { q: { en: "Are personnel files complete and kept in one secure place?", bn: "কর্মীদের ফাইল কি সম্পূর্ণ এবং এক জায়গায় নিরাপদে রাখা?" }, area: { en: "Personnel records", bn: "কর্মী রেকর্ড" } },
    { q: { en: "Do you have a salary structure with defined grades or bands?", bn: "নির্ধারিত গ্রেড বা ব্যান্ডসহ বেতন কাঠামো আছে কি?" }, area: { en: "Salary structure", bn: "বেতন কাঠামো" } },
    { q: { en: "Is payroll calculated and approved through a documented process?", bn: "পে-রোল কি নথিভুক্ত প্রক্রিয়ায় হিসাব ও অনুমোদন করা হয়?" }, area: { en: "Payroll process", bn: "পে-রোল প্রক্রিয়া" } },
    { q: { en: "Do reviews happen on a regular schedule against agreed goals?", bn: "নির্ধারিত লক্ষ্যের বিপরীতে নিয়মিত মূল্যায়ন হয় কি?" }, area: { en: "Performance reviews", bn: "পারফরম্যান্স মূল্যায়ন" } },
    { q: { en: "Is there a clear process for misconduct and discipline cases?", bn: "অসদাচরণ ও শৃঙ্খলাজনিত বিষয়ে স্পষ্ট প্রক্রিয়া আছে কি?" }, area: { en: "Discipline process", bn: "শৃঙ্খলা প্রক্রিয়া" } },
    { q: { en: "Can employees raise grievances and harassment complaints safely?", bn: "কর্মীরা কি নিরাপদে অভিযোগ ও হয়রানির বিষয় জানাতে পারেন?" }, area: { en: "Grievance and harassment channels", bn: "অভিযোগ ও হয়রানি প্রতিরোধ ব্যবস্থা" } },
    { q: { en: "When someone leaves, do you settle their final dues on time with a clear calculation?", bn: "কেউ চাকরি ছাড়লে স্পষ্ট হিসাবসহ সময়মতো চূড়ান্ত পাওনা পরিশোধ করা হয় কি?" }, area: { en: "Final settlement", bn: "চূড়ান্ত নিষ্পত্তি" } },
  ] as { q: Text; area: Text }[],
  bands: {
    strong: {
      en: "Your HR basics look solid. A review of recent labour law changes would confirm nothing has slipped.",
      bn: "আপনার HR-এর ভিত্তি মজবুত মনে হচ্ছে। শ্রম আইনের সাম্প্রতিক পরিবর্তনগুলো একবার মিলিয়ে দেখলে নিশ্চিত হওয়া যাবে কিছু বাদ পড়েনি।",
    },
    gaps: {
      en: "You have some good pieces in place, but the gaps below could become costly in an inspection or a dispute.",
      bn: "কিছু ভালো ব্যবস্থা আছে, তবে নিচের ঘাটতিগুলো পরিদর্শন বা বিরোধের সময় ব্যয়বহুল হতে পারে।",
    },
    risk: {
      en: "Several HR basics are missing, which leaves the company exposed. Start with the areas below, in order.",
      bn: "HR-এর কয়েকটি মৌলিক বিষয় অনুপস্থিত, যা প্রতিষ্ঠানকে ঝুঁকিতে ফেলছে। নিচের বিষয়গুলো ক্রমানুসারে শুরু করুন।",
    },
  },
};

export type HealthBand = keyof typeof HEALTH_CHECK.bands;

export function healthCheckResult(answers: string[]): { score: number; band: HealthBand; weakAreas: Text[] } {
  const pointsFor = (value: string) => HEALTH_CHECK.answers.find((answer) => answer.value === value)?.points ?? 0;
  const score = answers.reduce((sum, value) => sum + pointsFor(value), 0);
  const weakAreas = HEALTH_CHECK.questions
    .map((question, index) => ({ area: question.area, points: pointsFor(answers[index]) }))
    .filter((item) => item.points < 10)
    .sort((a, b) => a.points - b.points)
    .map((item) => item.area);
  const band: HealthBand = score >= 80 ? "strong" : score >= 50 ? "gaps" : "risk";
  return { score, band, weakAreas };
}
