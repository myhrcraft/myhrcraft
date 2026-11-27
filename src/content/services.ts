interface Text {
  en: string;
  bn: string;
}

export interface Service {
  slug: string;
  icon: "book" | "tree" | "coins" | "target" | "scales";
  title: Text;
  summary: Text;
  forWho: Text;
  deliverables: { en: string[]; bn: string[] };
  steps: { en: string[]; bn: string[] };
  faq: { q: Text; a: Text }[];
}

const commonSteps = {
  en: ["Free 30-minute HR check", "Scope and fixed-fee proposal", "Document review and interviews", "Draft, review and handover"],
  bn: ["৩০ মিনিটের ফ্রি HR চেক", "কাজের পরিধি ও নির্ধারিত ফি-র প্রস্তাব", "নথি পর্যালোচনা ও সাক্ষাৎকার", "খসড়া, পর্যালোচনা ও হস্তান্তর"],
};

export const SERVICES: Service[] = [
  {
    slug: "hr-manual",
    icon: "book",
    title: { en: "HR policy manual", bn: "HR পলিসি ম্যানুয়াল" },
    summary: {
      en: "One written rulebook for hiring, leave, pay, conduct and exits, written for how your company really works.",
      bn: "নিয়োগ, ছুটি, বেতন, আচরণ ও চাকরি ত্যাগের জন্য একটি লিখিত নিয়মাবলি, আপনার প্রতিষ্ঠানের বাস্তব কাজের ধরন অনুযায়ী।",
    },
    forWho: {
      en: "Growing companies where decisions depend on who you ask, and where old policies no longer match practice.",
      bn: "বাড়তে থাকা প্রতিষ্ঠান, যেখানে সিদ্ধান্ত নির্ভর করে কাকে জিজ্ঞেস করা হচ্ছে তার ওপর এবং পুরোনো নীতি আর বাস্তবের সঙ্গে মেলে না।",
    },
    deliverables: {
      en: ["A complete HR manual in English and Bangla", "Standard forms and letter templates", "A briefing session for managers", "A process for keeping it current"],
      bn: ["ইংরেজি ও বাংলায় পূর্ণাঙ্গ HR ম্যানুয়াল", "প্রমিত ফরম ও চিঠির টেমপ্লেট", "ম্যানেজারদের জন্য ব্রিফিং সেশন", "হালনাগাদ রাখার প্রক্রিয়া"],
    },
    steps: commonSteps,
    faq: [
      {
        q: { en: "Can you update our existing manual instead of starting over?", bn: "নতুন করে না লিখে আমাদের বিদ্যমান ম্যানুয়াল হালনাগাদ করা যাবে?" },
        a: { en: "Yes. We review what you have, keep what works and rewrite what does not match current law or practice.", bn: "হ্যাঁ। আমরা বিদ্যমান নথি পর্যালোচনা করি, যা কাজ করছে তা রাখি এবং যা বর্তমান আইন বা বাস্তবতার সঙ্গে মেলে না তা নতুন করে লিখি।" },
      },
    ],
  },
  {
    slug: "org-structure",
    icon: "tree",
    title: { en: "Organisation structure", bn: "সাংগঠনিক কাঠামো" },
    summary: {
      en: "Clear reporting lines, role definitions and job descriptions, so people know who decides what.",
      bn: "স্পষ্ট রিপোর্টিং লাইন, ভূমিকা ও জব ডেসক্রিপশন, যাতে সবাই জানেন কে কী সিদ্ধান্ত নেবেন।",
    },
    forWho: {
      en: "Founders and leaders whose company has outgrown informal reporting, or who are preparing to scale.",
      bn: "যেসব প্রতিষ্ঠাতা ও নেতার প্রতিষ্ঠান অনানুষ্ঠানিক রিপোর্টিংয়ের গণ্ডি ছাড়িয়ে গেছে, অথবা যাঁরা সম্প্রসারণের প্রস্তুতি নিচ্ছেন।",
    },
    deliverables: {
      en: ["Organisation chart for today and for the next stage", "Role map with reporting lines", "Job descriptions for key positions", "A decision-rights summary"],
      bn: ["বর্তমান ও পরবর্তী ধাপের সাংগঠনিক চার্ট", "রিপোর্টিং লাইনসহ ভূমিকার মানচিত্র", "গুরুত্বপূর্ণ পদের জব ডেসক্রিপশন", "সিদ্ধান্ত গ্রহণের ক্ষমতার সারসংক্ষেপ"],
    },
    steps: commonSteps,
    faq: [
      {
        q: { en: "Do we have to reorganise everyone?", bn: "সবাইকে কি নতুন করে সাজাতে হবে?" },
        a: { en: "No. Most work clarifies what already exists and then changes only what is causing real problems.", bn: "না। বেশিরভাগ কাজ হলো বিদ্যমান বিষয় স্পষ্ট করা, তারপর শুধু যেগুলো সত্যিই সমস্যা তৈরি করছে সেগুলো বদলানো।" },
      },
    ],
  },
  {
    slug: "salary-structure",
    icon: "coins",
    title: { en: "Salary structure", bn: "বেতন কাঠামো" },
    summary: {
      en: "Grades, bands and allowance rules that are fair internally and that you can afford and explain.",
      bn: "গ্রেড, ব্যান্ড ও ভাতার নিয়ম, যা অভ্যন্তরীণভাবে ন্যায্য এবং যা আপনি বহন ও ব্যাখ্যা করতে পারবেন।",
    },
    forWho: {
      en: "Companies where pay was set case by case, where salary questions keep coming up, or where key people are leaving.",
      bn: "যেসব প্রতিষ্ঠানে বেতন ঠিক হয়েছে আলাদা আলাদাভাবে, বেতন নিয়ে প্রশ্ন বারবার ওঠে, অথবা গুরুত্বপূর্ণ কর্মীরা চলে যাচ্ছেন।",
    },
    deliverables: {
      en: ["Job grading across the company", "Salary bands and allowance rules", "A cost model of the change", "Rules for increments and promotions"],
      bn: ["পুরো প্রতিষ্ঠানে পদের গ্রেডিং", "বেতন ব্যান্ড ও ভাতার নিয়ম", "পরিবর্তনের খরচের হিসাব", "ইনক্রিমেন্ট ও পদোন্নতির নিয়ম"],
    },
    steps: commonSteps,
    faq: [
      {
        q: { en: "Will our salary data stay confidential?", bn: "আমাদের বেতনের তথ্য কি গোপন থাকবে?" },
        a: { en: "Yes. Pay data is shared only with the named consultants on your project and is covered by a confidentiality agreement.", bn: "হ্যাঁ। বেতনের তথ্য শুধু আপনার প্রকল্পের নির্ধারিত পরামর্শকদের কাছে থাকে এবং গোপনীয়তা চুক্তির আওতায় থাকে।" },
      },
    ],
  },
  {
    slug: "performance-system",
    icon: "target",
    title: { en: "Performance system", bn: "পারফরম্যান্স ব্যবস্থা" },
    summary: {
      en: "KPIs, review forms and a yearly cycle that managers will actually use and that connects to pay.",
      bn: "KPI, মূল্যায়ন ফরম ও বার্ষিক চক্র, যা ম্যানেজাররা সত্যিই ব্যবহার করবেন এবং যা বেতনের সঙ্গে যুক্ত।",
    },
    forWho: {
      en: "Companies whose appraisals have become a formality, or that have no system at all.",
      bn: "যেসব প্রতিষ্ঠানে মূল্যায়ন শুধু আনুষ্ঠানিকতা, অথবা কোনো ব্যবস্থাই নেই।",
    },
    deliverables: {
      en: ["KPIs for key roles", "Review forms and a rating scale", "A calibration process", "Manager training on feedback conversations"],
      bn: ["গুরুত্বপূর্ণ পদের KPI", "মূল্যায়ন ফরম ও রেটিং স্কেল", "ক্যালিব্রেশন প্রক্রিয়া", "ফিডব্যাক আলোচনায় ম্যানেজারদের প্রশিক্ষণ"],
    },
    steps: commonSteps,
    faq: [
      {
        q: { en: "How long until the first review cycle can run?", bn: "প্রথম মূল্যায়ন চক্র চালু হতে কত সময় লাগে?" },
        a: { en: "It depends on your size and how much already exists. We give you a dated plan in the proposal after the free HR check.", bn: "এটি নির্ভর করে আপনার প্রতিষ্ঠানের আকার ও বিদ্যমান ব্যবস্থার ওপর। ফ্রি HR চেকের পর প্রস্তাবে আমরা তারিখসহ পরিকল্পনা দিই।" },
      },
    ],
  },
  {
    slug: "labour-act-audit",
    icon: "scales",
    title: { en: "Labour Act audit", bn: "শ্রম আইন অডিট" },
    summary: {
      en: "A section-by-section check of your documents and practice against current labour law, with a prioritised fix list.",
      bn: "বর্তমান শ্রম আইনের সঙ্গে আপনার নথি ও বাস্তব চর্চার ধারাভিত্তিক যাচাই, অগ্রাধিকারভিত্তিক সংশোধন তালিকাসহ।",
    },
    forWho: {
      en: "Companies that want to know where they stand after recent changes in labour law, before an inspection or a dispute forces the question.",
      bn: "যেসব প্রতিষ্ঠান শ্রম আইনের সাম্প্রতিক পরিবর্তনের পর নিজেদের অবস্থান জানতে চায়, পরিদর্শন বা বিরোধ সামনে আসার আগেই।",
    },
    deliverables: {
      en: ["A written audit report", "A risk-rated list of gaps", "Corrected letter and form templates", "A follow-up review of the fixes"],
      bn: ["লিখিত অডিট রিপোর্ট", "ঝুঁকি অনুযায়ী সাজানো ঘাটতির তালিকা", "সংশোধিত চিঠি ও ফরমের টেমপ্লেট", "সংশোধনের পর ফলো-আপ পর্যালোচনা"],
    },
    steps: commonSteps,
    faq: [
      {
        q: { en: "Does this replace legal advice?", bn: "এটি কি আইনি পরামর্শের বিকল্প?" },
        a: { en: "No. It is an HR compliance review. For disputes or court matters, we work alongside your lawyer.", bn: "না। এটি একটি HR কমপ্লায়েন্স পর্যালোচনা। বিরোধ বা আদালত সংক্রান্ত বিষয়ে আমরা আপনার আইনজীবীর সঙ্গে কাজ করি।" },
      },
    ],
  },
];

export function getService(slug: string) {
  return SERVICES.find((service) => service.slug === slug);
}
