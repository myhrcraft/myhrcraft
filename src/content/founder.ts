import type { Locale } from "@/lib/i18n";

// The founder's public profile, used on the About page, the home page and in structured data.
// Every fact here comes from his LinkedIn profile (Experience read from the owner's screenshot) or his consultant
// profile at abpbd.org, both 2026-11-27. Add nothing that is not on record: no invented employers, degrees, clients or numbers.
// Employers appear as plain text, as on LinkedIn. Never show another company's logo.
// The vision text is written in MYHRCRAFT's voice and still needs his approval; it is not a quote.

type Text = Record<Locale, string>;

export const FOUNDER = {
  /** Anchor on the About page, and the fragment of the Person's @id in structured data. */
  anchor: "founder",
  name: { en: "Md. Emdadul Karim", bn: "মো. এমদাদুল করিম" } satisfies Text,
  role: { en: "Founder & CEO, MYHRCRAFT", bn: "প্রতিষ্ঠাতা ও প্রধান নির্বাহী, MYHRCRAFT" } satisfies Text,
  jobTitle: "Founder & CEO",
  headline: {
    en: "HR and Organisational Development consultant. Certified specialist in KPI and competency-based performance management, talent management and leadership succession planning.",
    bn: "HR ও অর্গানাইজেশনাল ডেভেলপমেন্ট কনসালট্যান্ট। KPI ও কম্পিটেন্সি-ভিত্তিক পারফরম্যান্স ম্যানেজমেন্ট, ট্যালেন্ট ম্যানেজমেন্ট এবং লিডারশিপ সাকসেশন প্ল্যানিংয়ে সনদপ্রাপ্ত বিশেষজ্ঞ।",
  } satisfies Text,
  intro: {
    en: [
      "Md. Emdadul Karim founded MYHRCRAFT to give Bangladeshi companies HR that works in practice, not only on paper. He has worked in human resources since 2005, and since 2015 has led HR as Head of HR or General Manager at groups including Bata, Walton and Lotto Bangladesh. With 3 more years in merchandising and manufacturing operations, he builds HR systems that fit how the business actually runs.",
      "From Dhaka, he advises organisations on organisational development, strategic recruitment, KPI and Balanced Scorecard design, competency-based performance management, reward management, change management and HR policy. Since 2019 he has also taught PGD HR classes as HR & OD faculty at the Academy of Business Professionals. The methods he uses with clients are the methods MYHRCRAFT teaches.",
    ],
    bn: [
      "মো. এমদাদুল করিম MYHRCRAFT প্রতিষ্ঠা করেছেন, যাতে বাংলাদেশের প্রতিষ্ঠানগুলো শুধু কাগজে নয়, বাস্তবে কাজ করে এমন HR পায়। ২০০৫ সাল থেকে তিনি মানবসম্পদে কাজ করছেন, এবং ২০১৫ সাল থেকে বাটা, ওয়ালটন ও লোটো বাংলাদেশসহ বিভিন্ন গ্রুপে হেড অব HR বা জেনারেল ম্যানেজার হিসেবে HR-এর নেতৃত্ব দিয়েছেন। মার্চেন্ডাইজিং ও ম্যানুফ্যাকচারিং অপারেশনে আরও ৩ বছরের অভিজ্ঞতা থাকায় তিনি এমন HR ব্যবস্থা গড়েন যা ব্যবসা আসলে যেভাবে চলে তার সাথে মেলে।",
      "ঢাকা থেকে তিনি প্রতিষ্ঠানগুলোকে অর্গানাইজেশনাল ডেভেলপমেন্ট, স্ট্র্যাটেজিক রিক্রুটমেন্ট, KPI ও ব্যালান্সড স্কোরকার্ড, কম্পিটেন্সি-ভিত্তিক পারফরম্যান্স ম্যানেজমেন্ট, রিওয়ার্ড ম্যানেজমেন্ট, চেঞ্জ ম্যানেজমেন্ট ও HR পলিসি বিষয়ে পরামর্শ দেন। ২০১৯ সাল থেকে তিনি একাডেমি অব বিজনেস প্রফেশনালস-এ HR ও OD ফ্যাকাল্টি হিসেবে PGD HR ক্লাসও নিচ্ছেন। ক্লায়েন্টের সাথে তিনি যে পদ্ধতিতে কাজ করেন, MYHRCRAFT সেই পদ্ধতিই শেখায়।",
    ],
  } satisfies Record<Locale, string[]>,
  /** Short line for the home page. */
  teaser: {
    en: "20+ years in human resources, more than 11 of them leading HR as Head of HR or General Manager at groups including Bata, Walton and Lotto Bangladesh. Certified in KPI and competency-based performance management, talent management and leadership succession planning.",
    bn: "মানবসম্পদে ২০+ বছর, যার ১১ বছরের বেশি বাটা, ওয়ালটন ও লোটো বাংলাদেশসহ বিভিন্ন গ্রুপে হেড অব HR বা জেনারেল ম্যানেজার হিসেবে। KPI ও কম্পিটেন্সি-ভিত্তিক পারফরম্যান্স ম্যানেজমেন্ট, ট্যালেন্ট ম্যানেজমেন্ট ও লিডারশিপ সাকসেশন প্ল্যানিংয়ে সনদপ্রাপ্ত।",
  } satisfies Text,
  vision: {
    title: { en: "The vision behind MYHRCRAFT", bn: "MYHRCRAFT-এর পেছনের ভাবনা" } satisfies Text,
    body: {
      en: "Every Bangladeshi company, from a fifty-person SME to a large group, should be able to measure performance fairly, grow its own leaders and keep its best people. MYHRCRAFT exists to make that practical: KPIs people understand, competency frameworks managers actually use, and succession plans written down before they are needed.",
      bn: "পঞ্চাশ জনের SME থেকে বড় গ্রুপ পর্যন্ত, বাংলাদেশের প্রতিটি প্রতিষ্ঠানের উচিত ন্যায্যভাবে পারফরম্যান্স মাপতে পারা, নিজেদের নেতা নিজেরাই তৈরি করা এবং সেরা মানুষদের ধরে রাখা। MYHRCRAFT সেটাকে বাস্তবসম্মত করতে কাজ করে: সবাই বোঝে এমন KPI, ম্যানেজাররা সত্যিই ব্যবহার করেন এমন কম্পিটেন্সি ফ্রেমওয়ার্ক, এবং প্রয়োজনের আগেই লিখে রাখা সাকসেশন প্ল্যান।",
    } satisfies Text,
  },
  stats: [
    { value: { en: "20+", bn: "২০+" }, label: { en: "Years in human resources, since 2005", bn: "বছর মানবসম্পদে, ২০০৫ থেকে" } },
    { value: { en: "11+", bn: "১১+" }, label: { en: "Years as Head of HR or General Manager", bn: "বছর হেড অব HR বা জেনারেল ম্যানেজার হিসেবে" } },
    { value: { en: "7+", bn: "৭+" }, label: { en: "Years teaching PGD HR classes", bn: "বছর PGD HR ক্লাস নিচ্ছেন" } },
    { value: { en: "10,000+", bn: "১০,০০০+" }, label: { en: "Professionals follow his work on LinkedIn", bn: "পেশাজীবী LinkedIn-এ তাঁর কাজ অনুসরণ করেন" } },
  ],
  expertise: [
    {
      t: { en: "Strategic HR management", bn: "স্ট্র্যাটেজিক HR ম্যানেজমেন্ট" },
      b: { en: "HR strategy, workforce planning and policy tied to business goals.", bn: "ব্যবসার লক্ষ্যের সাথে যুক্ত HR কৌশল, ওয়ার্কফোর্স প্ল্যানিং ও পলিসি।" },
    },
    {
      t: { en: "Organisational development", bn: "অর্গানাইজেশনাল ডেভেলপমেন্ট" },
      b: { en: "Structure, roles and organisational effectiveness, with change management to make it stick.", bn: "কাঠামো, ভূমিকা ও প্রাতিষ্ঠানিক কার্যকারিতা, আর তা টিকিয়ে রাখতে চেঞ্জ ম্যানেজমেন্ট।" },
    },
    {
      t: { en: "KPI and Balanced Scorecard", bn: "KPI ও ব্যালান্সড স্কোরকার্ড" },
      b: { en: "Measures that link each role to company results.", bn: "প্রতিটি পদকে প্রতিষ্ঠানের ফলাফলের সাথে যুক্ত করে এমন পরিমাপ।" },
    },
    {
      t: { en: "Competency-based performance management", bn: "কম্পিটেন্সি-ভিত্তিক পারফরম্যান্স ম্যানেজমেন্ট" },
      b: { en: "Competency frameworks, appraisal cycles and the link from performance to reward.", bn: "কম্পিটেন্সি ফ্রেমওয়ার্ক, মূল্যায়ন চক্র এবং পারফরম্যান্স থেকে পুরস্কারের সংযোগ।" },
    },
    {
      t: { en: "Talent management and succession planning", bn: "ট্যালেন্ট ম্যানেজমেন্ট ও সাকসেশন প্ল্যানিং" },
      b: { en: "Identifying future leaders and preparing them before key roles fall vacant.", bn: "ভবিষ্যৎ নেতা চিহ্নিত করা এবং গুরুত্বপূর্ণ পদ খালি হওয়ার আগেই তাঁদের প্রস্তুত করা।" },
    },
    {
      t: { en: "Strategic recruitment", bn: "স্ট্র্যাটেজিক রিক্রুটমেন্ট" },
      b: { en: "Hiring and onboarding built around the competencies each role needs.", bn: "প্রতিটি পদের প্রয়োজনীয় কম্পিটেন্সি ধরে নিয়োগ ও অনবোর্ডিং।" },
    },
    {
      t: { en: "Leadership and learning development", bn: "লিডারশিপ ও লার্নিং ডেভেলপমেন্ট" },
      b: { en: "Training that builds managers and HR teams, not attendance sheets.", bn: "উপস্থিতির খাতা নয়, ম্যানেজার ও HR টিম গড়ে তোলে এমন প্রশিক্ষণ।" },
    },
    {
      t: { en: "Reward, compensation and benefits", bn: "রিওয়ার্ড, কম্পেনসেশন ও বেনিফিটস" },
      b: { en: "Pay and reward structures that are fair, clear and affordable.", bn: "ন্যায্য, স্পষ্ট ও সামর্থ্যের মধ্যে বেতন ও পুরস্কার কাঠামো।" },
    },
  ],
  credentials: [
    { kind: { en: "Certification", bn: "সনদ" }, t: { en: "Certified Comprehensive KPI & Competency-Based PMS Specialist", bn: "সার্টিফাইড কম্প্রিহেনসিভ KPI ও কম্পিটেন্সি-বেসড PMS স্পেশালিস্ট" } },
    { kind: { en: "Certification", bn: "সনদ" }, t: { en: "Certified Talent Management & Leadership Succession Planning Specialist", bn: "সার্টিফাইড ট্যালেন্ট ম্যানেজমেন্ট ও লিডারশিপ সাকসেশন প্ল্যানিং স্পেশালিস্ট" } },
    { kind: { en: "Education", bn: "শিক্ষা" }, t: { en: "Northern University Bangladesh", bn: "নর্দার্ন ইউনিভার্সিটি বাংলাদেশ" } },
    { kind: { en: "Teaching", bn: "শিক্ষকতা" }, t: { en: "Faculty, HR & OD Specialist, Academy of Business Professionals (PGD HR), since 2019", bn: "ফ্যাকাল্টি, HR ও OD স্পেশালিস্ট, একাডেমি অব বিজনেস প্রফেশনালস (PGD HR), ২০১৯ থেকে" } },
    { kind: { en: "Industries", bn: "খাত" }, t: { en: "Apparel and textiles, footwear and retail, electronics, hospitality, BPO, development sector", bn: "অ্যাপারেল ও টেক্সটাইল, ফুটওয়্যার ও রিটেইল, ইলেকট্রনিক্স, হসপিটালিটি, BPO, উন্নয়ন খাত" } },
    { kind: { en: "Based in", bn: "অবস্থান" }, t: { en: "Dhaka, Bangladesh", bn: "ঢাকা, বাংলাদেশ" } },
  ],
  /** Search engines read these as the topics he is known for. From his LinkedIn skills. */
  knowsAbout: [
    "Human Resources",
    "Organisational Development",
    "KPI",
    "Balanced Scorecard",
    "Competency Framework",
    "Competency-Based Performance Management",
    "Performance Appraisal",
    "Talent Management",
    "Leadership Succession Planning",
    "Strategic Recruitment",
    "Learning and Development",
    "Leadership Development",
    "Change Management",
    "Reward Management",
    "Compensation and Benefits",
    "Workforce Planning",
    "HR Policy",
    "HR Analytics",
    "HR Business Partnering",
    "Onboarding",
  ],
  /** His career as listed on LinkedIn, newest first. Three Munshi companies with the same dates are one entry. */
  career: [
    {
      title: "General Manager, Human Resources, Admin & Compliance (Corporate)",
      org: "Bitopi Group",
      period: { en: "Jan 2026 – Present", bn: "জানু ২০২৬ – বর্তমান" },
      place: { en: "Mirpur, Dhaka", bn: "মিরপুর, ঢাকা" },
      points: {
        en: ["Building the organisation on competency-based talent acquisition, KPI-based performance management and L&D, aligned with business goals."],
        bn: ["কম্পিটেন্সি-ভিত্তিক ট্যালেন্ট অ্যাকুইজিশন, KPI-ভিত্তিক পারফরম্যান্স ম্যানেজমেন্ট ও L&D-এর ভিত্তিতে, ব্যবসার লক্ষ্যের সাথে মিলিয়ে প্রতিষ্ঠান গড়া।"],
      },
    },
    {
      title: "Faculty, HR & OD Specialist (part-time)",
      org: "Academy of Business Professionals (ABP)",
      period: { en: "Mar 2019 – Present", bn: "মার্চ ২০১৯ – বর্তমান" },
      place: { en: "Bangladesh", bn: "বাংলাদেশ" },
      points: {
        en: [
          "Teaches PGD HR classes.",
          "Designs HR policy, customised training, competency-based KPI, competency-based recruitment and leadership succession planning for companies.",
        ],
        bn: [
          "PGD HR ক্লাস নেন।",
          "বিভিন্ন প্রতিষ্ঠানের জন্য HR পলিসি, কাস্টমাইজড প্রশিক্ষণ, কম্পিটেন্সি-ভিত্তিক KPI, কম্পিটেন্সি-ভিত্তিক নিয়োগ ও লিডারশিপ সাকসেশন প্ল্যানিং ডিজাইন করেন।",
        ],
      },
    },
    {
      title: "Chief HR Consultant, Human Capital Consulting & Performance Excellence Division",
      org: "Serviq BPO Limited",
      period: { en: "Oct 2025 – Jan 2026", bn: "অক্টো ২০২৫ – জানু ২০২৬" },
      place: { en: "Banani, Dhaka", bn: "বনানী, ঢাকা" },
      points: {
        en: [
          "Job analysis and workload calculation, competency-based role profiling, executive search and organogram restructuring.",
          "KPI and OKR-based performance management, succession planning and employee development plans.",
          "Training needs analysis, management development programmes and ROI of training; HR audit, benchmarking and pay surveys.",
        ],
        bn: [
          "জব অ্যানালাইসিস ও ওয়ার্কলোড ক্যালকুলেশন, কম্পিটেন্সি-ভিত্তিক রোল প্রোফাইলিং, এক্সিকিউটিভ সার্চ ও অর্গানোগ্রাম পুনর্গঠন।",
          "KPI ও OKR-ভিত্তিক পারফরম্যান্স ম্যানেজমেন্ট, সাকসেশন প্ল্যানিং ও এমপ্লয়ি ডেভেলপমেন্ট প্ল্যান।",
          "ট্রেনিং নিড অ্যানালাইসিস, ম্যানেজমেন্ট ডেভেলপমেন্ট প্রোগ্রাম ও প্রশিক্ষণের ROI; HR অডিট, বেঞ্চমার্কিং ও বেতন জরিপ।",
        ],
      },
    },
    {
      title: "General Manager",
      org: "Lotto Sport Italia SpA",
      period: { en: "Mar 2022 – Oct 2025", bn: "মার্চ ২০২২ – অক্টো ২০২৫" },
      place: { en: "Gazipur, Dhaka", bn: "গাজীপুর, ঢাকা" },
      points: { en: [], bn: [] },
    },
    {
      title: "Head of Human Resources",
      org: "Walton Group",
      period: { en: "Jun 2021 – Feb 2022", bn: "জুন ২০২১ – ফেব্রু ২০২২" },
      place: { en: "Bangladesh", bn: "বাংলাদেশ" },
      points: {
        en: [
          "Talent acquisition and employer branding; transformation and change management.",
          "HR metrics, compensation and benefits, KPI-based performance and reward management, and the HR business partner model.",
          "HR policy, HR automation, and training for corporate management staff.",
        ],
        bn: [
          "ট্যালেন্ট অ্যাকুইজিশন ও এমপ্লয়ার ব্র্যান্ডিং; ট্রান্সফরমেশন ও চেঞ্জ ম্যানেজমেন্ট।",
          "HR মেট্রিক্স, কম্পেনসেশন ও বেনিফিটস, KPI-ভিত্তিক পারফরম্যান্স ও রিওয়ার্ড ম্যানেজমেন্ট, এবং HR বিজনেস পার্টনার মডেল।",
          "HR পলিসি, HR অটোমেশন এবং কর্পোরেট ম্যানেজমেন্ট স্টাফদের প্রশিক্ষণ।",
        ],
      },
    },
    {
      title: "Group Head of HR & Admin (General Manager)",
      org: "Munshi Group: Munshi HR Solutions, Munshi Enterprise, MBM-Munshi Bangladesh",
      period: { en: "Feb 2019 – May 2021", bn: "ফেব্রু ২০১৯ – মে ২০২১" },
      place: { en: "Dhaka", bn: "ঢাকা" },
      points: {
        en: [
          "Strategy-driven HR planning, and periodic review of HR and corporate strategy.",
          "Compensation and benefits policy, the performance and reward system, and a personal scorecard (KPI) for every employee.",
          "Training by needs assessment and employee development programme, HRIS roll-out across the group, and employee relations across business units.",
        ],
        bn: [
          "কৌশলভিত্তিক HR প্ল্যানিং এবং HR ও কর্পোরেট কৌশলের নিয়মিত পর্যালোচনা।",
          "কম্পেনসেশন ও বেনিফিটস পলিসি, পারফরম্যান্স ও রিওয়ার্ড সিস্টেম, এবং প্রত্যেক কর্মীর জন্য পার্সোনাল স্কোরকার্ড (KPI)।",
          "নিড অ্যাসেসমেন্ট ও এমপ্লয়ি ডেভেলপমেন্ট প্রোগ্রাম অনুযায়ী প্রশিক্ষণ, গ্রুপজুড়ে HRIS চালু, এবং বিভিন্ন বিজনেস ইউনিটে এমপ্লয়ি রিলেশনস।",
        ],
      },
    },
    {
      title: "Head of Human Resources & Administration (General Manager), Lotto BD",
      org: "Express Leather Products Ltd., licensee of Lotto Sport Italia",
      period: { en: "Mar 2015 – Feb 2019", bn: "মার্চ ২০১৫ – ফেব্রু ২০১৯" },
      place: { en: "Tongi, Gazipur", bn: "টঙ্গী, গাজীপুর" },
      points: {
        en: [
          "Manpower planning for management, sales and factories; competency-based recruitment and retention.",
          "Performance management through IPR and KPI, talent development and succession planning, and reward tied to performance results.",
          "HR and sales incentive policy, factory and outlet compliance, the management trainee programme and the yearly HR budget.",
        ],
        bn: [
          "ম্যানেজমেন্ট, সেলস ও ফ্যাক্টরির জন্য ম্যানপাওয়ার প্ল্যানিং; কম্পিটেন্সি-ভিত্তিক নিয়োগ ও রিটেনশন।",
          "IPR ও KPI-এর মাধ্যমে পারফরম্যান্স ম্যানেজমেন্ট, ট্যালেন্ট ডেভেলপমেন্ট ও সাকসেশন প্ল্যানিং, এবং পারফরম্যান্স ফলাফল অনুযায়ী পুরস্কার।",
          "HR ও সেলস ইনসেনটিভ পলিসি, ফ্যাক্টরি ও আউটলেট কমপ্লায়েন্স, ম্যানেজমেন্ট ট্রেইনি প্রোগ্রাম এবং বার্ষিক HR বাজেট।",
        ],
      },
    },
    {
      title: "Senior Manager, Organization Development, Human Resources",
      org: "Bata",
      period: { en: "Sep 2012 – Feb 2015", bn: "সেপ্টে ২০১২ – ফেব্রু ২০১৫" },
      place: { en: "Corporate Office, Bangladesh", bn: "কর্পোরেট অফিস, বাংলাদেশ" },
      points: {
        en: [
          "Strategic manpower planning, competency-based recruitment, and performance management through IPR and KPI.",
          "Talent development, succession planning and retention of top performers.",
          "Step-up courses, the Bata interchange and management trainee programmes, the yearly HR budget and job descriptions.",
        ],
        bn: [
          "স্ট্র্যাটেজিক ম্যানপাওয়ার প্ল্যানিং, কম্পিটেন্সি-ভিত্তিক নিয়োগ, এবং IPR ও KPI-এর মাধ্যমে পারফরম্যান্স ম্যানেজমেন্ট।",
          "ট্যালেন্ট ডেভেলপমেন্ট, সাকসেশন প্ল্যানিং ও সেরা পারফর্মারদের ধরে রাখা।",
          "স্টেপ-আপ কোর্স, বাটা ইন্টারচেঞ্জ ও ম্যানেজমেন্ট ট্রেইনি প্রোগ্রাম, বার্ষিক HR বাজেট ও জব ডেসক্রিপশন।",
        ],
      },
    },
    {
      title: "Manager, Training & Development",
      org: "Epyllion Group",
      period: { en: "May 2012 – Aug 2012", bn: "মে ২০১২ – আগ ২০১২" },
      place: { en: "Mirpur, Dhaka", bn: "মিরপুর, ঢাকা" },
      points: {
        en: ["Learning and development strategy, training needs assessment, workshops and e-learning, and reporting on the ROI of training."],
        bn: ["লার্নিং ও ডেভেলপমেন্ট কৌশল, ট্রেনিং নিড অ্যাসেসমেন্ট, ওয়ার্কশপ ও ই-লার্নিং, এবং প্রশিক্ষণের ROI রিপোর্ট।"],
      },
    },
    {
      title: "Assistant Manager (In-charge), Training & Development, Group HR",
      org: "Viyellatex Group",
      period: { en: "Oct 2009 – Apr 2012", bn: "অক্টো ২০০৯ – এপ্রি ২০১২" },
      place: { en: "Tongi, Gazipur", bn: "টঙ্গী, গাজীপুর" },
      points: {
        en: [
          "Management trainee and trainee officer programmes, the annual training calendar and the yearly KPI and development programme.",
          "Training manuals and curricula, university symposiums for talent hunting, and in-house trainer development.",
        ],
        bn: [
          "ম্যানেজমেন্ট ট্রেইনি ও ট্রেইনি অফিসার প্রোগ্রাম, বার্ষিক প্রশিক্ষণ ক্যালেন্ডার এবং বার্ষিক KPI ও ডেভেলপমেন্ট প্রোগ্রাম।",
          "ট্রেনিং ম্যানুয়াল ও কারিকুলাম, ট্যালেন্ট হান্টের জন্য বিশ্ববিদ্যালয়ে সিম্পোজিয়াম, এবং ইন-হাউস ট্রেইনার তৈরি।",
        ],
      },
    },
    {
      title: "Assistant Manager, HR & Training",
      org: "Dhaka Regency Hotel",
      period: { en: "Nov 2006 – Sep 2009", bn: "নভে ২০০৬ – সেপ্টে ২০০৯" },
      place: { en: "Dhaka", bn: "ঢাকা" },
      points: {
        en: ["HR and administration policy, recruitment through to disciplinary procedure, compensation and benefits in line with the law, performance appraisal and management training."],
        bn: ["HR ও প্রশাসনিক পলিসি, নিয়োগ থেকে শৃঙ্খলামূলক প্রক্রিয়া, আইন মেনে কম্পেনসেশন ও বেনিফিটস, পারফরম্যান্স অ্যাপ্রেইজাল ও ম্যানেজমেন্ট প্রশিক্ষণ।"],
      },
    },
    {
      title: "Management Trainee, Human Resources",
      org: "Dhaka Ahsania Mission",
      period: { en: "Mar 2005 – Oct 2006", bn: "মার্চ ২০০৫ – অক্টো ২০০৬" },
      place: { en: "Dhaka", bn: "ঢাকা" },
      points: {
        en: ["Recruitment and interviews, attendance and leave, and office administration."],
        bn: ["নিয়োগ ও ইন্টারভিউ, উপস্থিতি ও ছুটি, এবং অফিস প্রশাসন।"],
      },
    },
  ],
  linkedin: "https://www.linkedin.com/in/md-emdadul-karim",
  /** 1200x630 share card, made by scripts/founder-card.mjs. */
  ogImage: "/og/emdadul-karim.png",
};
