// Starter drafts. These need review by your own legal adviser before launch, because they set out
// commitments MYHRCRAFT will be held to. SSLCommerz also asks to see these pages at merchant approval.

export interface LegalPage {
  title: { en: string; bn: string };
  description: { en: string; bn: string };
  body: { en: string; bn: string };
}

export const LEGAL: Record<string, LegalPage> = {
  privacy: {
    title: { en: "Privacy policy", bn: "প্রাইভেসি পলিসি" },
    description: {
      en: "What personal data MYHRCRAFT collects, why, how long it is kept and how to ask for it to be corrected or deleted.",
      bn: "MYHRCRAFT কোন ব্যক্তিগত তথ্য সংগ্রহ করে, কেন, কতদিন রাখে এবং তা সংশোধন বা মুছে ফেলার অনুরোধ কীভাবে করবেন।",
    },
    body: {
      en: `## What we collect

- **Enquiries:** your name, phone, email, company and company size when you fill in a form.
- **Accounts:** your name, email, password (stored only in hashed form) and the profile details you add.
- **Learning records:** course progress, quiz and exam results, assignments, points and certificates.
- **Payments:** order details and the transaction reference. Card and mobile banking details are handled by our payment gateway and never reach our servers.

## Why we use it

To reply to you, deliver services you bought, issue and verify certificates, send invoices, and improve the site. We send marketing email only if you subscribe, and you can leave at any time.

## What others can see

Your name appears on the public leaderboard and your profile is public only if you opt in. If someone verifies a certificate using its ID, they see the holder's name, the course, the competencies and the date. Verification pages are not indexed by search engines.

## Who we share it with

Service providers that run the platform: hosting, email and our payment gateway. We do not sell personal data.

## Cookies and analytics

We use essential cookies to keep you signed in. Google Analytics loads only if you allow it.

## Keeping and deleting data

We keep certificate and financial records for as long as they must stay verifiable or as the law requires. You can ask us to correct or delete other personal data by contacting us.

## Your rights

You can ask what we hold about you, ask us to correct it, or withdraw consent, including under the Bangladesh Personal Data Protection Ordinance 2025 and any law that replaces it.`,
      bn: `## আমরা কী সংগ্রহ করি

- **যোগাযোগ:** ফরম পূরণের সময় আপনার নাম, ফোন, ইমেইল, প্রতিষ্ঠান ও প্রতিষ্ঠানের আকার।
- **অ্যাকাউন্ট:** আপনার নাম, ইমেইল, পাসওয়ার্ড (শুধু হ্যাশ করা অবস্থায়) ও আপনার যোগ করা প্রোফাইলের তথ্য।
- **শেখার রেকর্ড:** কোর্সের অগ্রগতি, কুইজ ও পরীক্ষার ফল, অ্যাসাইনমেন্ট, পয়েন্ট ও সনদ।
- **পেমেন্ট:** অর্ডারের বিবরণ ও লেনদেনের রেফারেন্স। কার্ড ও মোবাইল ব্যাংকিংয়ের তথ্য পেমেন্ট গেটওয়ে পরিচালনা করে, আমাদের সার্ভারে আসে না।

## কেন ব্যবহার করি

আপনাকে উত্তর দিতে, কেনা সেবা দিতে, সনদ ইস্যু ও যাচাই করতে, ইনভয়েস পাঠাতে এবং সাইট উন্নত করতে। সাবস্ক্রাইব করলেই শুধু মার্কেটিং ইমেইল পাঠানো হয় এবং যেকোনো সময় বন্ধ করা যায়।

## অন্যরা কী দেখতে পারেন

আপনি সম্মতি দিলেই শুধু আপনার নাম পাবলিক লিডারবোর্ডে আসবে এবং প্রোফাইল পাবলিক হবে। কেউ সনদ আইডি দিয়ে যাচাই করলে সনদধারীর নাম, কোর্স, দক্ষতা ও তারিখ দেখতে পান। যাচাইয়ের পেজ সার্চ ইঞ্জিনে ইনডেক্স হয় না।

## কাদের সঙ্গে শেয়ার করি

প্ল্যাটফর্ম পরিচালনাকারী সেবাদাতা: হোস্টিং, ইমেইল ও পেমেন্ট গেটওয়ে। আমরা ব্যক্তিগত তথ্য বিক্রি করি না।

## কুকি ও অ্যানালিটিক্স

সাইন ইন রাখতে প্রয়োজনীয় কুকি ব্যবহার করা হয়। আপনি অনুমতি দিলেই শুধু Google Analytics চালু হয়।

## তথ্য সংরক্ষণ ও মুছে ফেলা

সনদ যাচাইযোগ্য রাখতে এবং আইন অনুযায়ী প্রয়োজনীয় সময় পর্যন্ত সনদ ও আর্থিক রেকর্ড রাখা হয়। অন্যান্য ব্যক্তিগত তথ্য সংশোধন বা মুছে ফেলতে আমাদের সঙ্গে যোগাযোগ করুন।

## আপনার অধিকার

আপনি জানতে পারেন আমাদের কাছে আপনার কী তথ্য আছে, তা সংশোধন করতে বলতে পারেন বা সম্মতি প্রত্যাহার করতে পারেন, বাংলাদেশ ব্যক্তিগত উপাত্ত সুরক্ষা অধ্যাদেশ ২০২৫ ও এর স্থলাভিষিক্ত যেকোনো আইনের আওতায়ও।`,
    },
  },
  terms: {
    title: { en: "Terms of service", bn: "ব্যবহারের শর্তাবলি" },
    description: {
      en: "The terms for using MYHRCRAFT, buying courses and services, and taking certification exams.",
      bn: "MYHRCRAFT ব্যবহার, কোর্স ও সেবা ক্রয় এবং সার্টিফিকেশন পরীক্ষা দেওয়ার শর্তাবলি।",
    },
    body: {
      en: `## Your account

Keep your login private. An account belongs to one person, and sharing course or exam access is not allowed.

## Courses and content

Course access is for your own learning. You may not copy, resell or publish course materials.

## Exams and certificates

Exams must be your own work. We log time limits and tab switches, and we may hold, void or revoke a result where there is evidence of cheating. A revoked certificate shows as revoked on its verification page.

## Consultancy services

Consultancy work is governed by the signed proposal for that project, including its fee, scope and advance payment.

## Not legal advice

Blog posts, templates and course content are general information. They do not replace advice from a qualified lawyer on your specific situation.

## Payments

Prices are in Bangladeshi Taka. Payments are processed by our payment gateway. See the refund policy for refunds and transfers.

## Changes

We may update these terms. The date on this page shows the latest version.`,
      bn: `## আপনার অ্যাকাউন্ট

লগইন তথ্য গোপন রাখুন। একটি অ্যাকাউন্ট একজনের জন্য; কোর্স বা পরীক্ষার অ্যাক্সেস শেয়ার করা যাবে না।

## কোর্স ও বিষয়বস্তু

কোর্সের অ্যাক্সেস আপনার নিজের শেখার জন্য। কোর্সের উপকরণ কপি, পুনরায় বিক্রি বা প্রকাশ করা যাবে না।

## পরীক্ষা ও সনদ

পরীক্ষা আপনার নিজের দিতে হবে। আমরা সময়সীমা ও ট্যাব পরিবর্তনের রেকর্ড রাখি এবং প্রতারণার প্রমাণ থাকলে ফল স্থগিত, বাতিল বা প্রত্যাহার করতে পারি। প্রত্যাহার করা সনদ যাচাই পেজে প্রত্যাহার করা হিসেবেই দেখাবে।

## কনসালটেন্সি সেবা

কনসালটেন্সির কাজ সেই প্রকল্পের স্বাক্ষরিত প্রস্তাব অনুযায়ী চলবে, যার মধ্যে ফি, কাজের পরিধি ও অগ্রিম পরিশোধ অন্তর্ভুক্ত।

## আইনি পরামর্শ নয়

ব্লগ, টেমপ্লেট ও কোর্সের বিষয়বস্তু সাধারণ তথ্য। আপনার নির্দিষ্ট পরিস্থিতিতে যোগ্য আইনজীবীর পরামর্শের বিকল্প নয়।

## পেমেন্ট

মূল্য বাংলাদেশি টাকায়। পেমেন্ট আমাদের পেমেন্ট গেটওয়ের মাধ্যমে হয়। রিফান্ড ও ট্রান্সফারের জন্য রিফান্ড পলিসি দেখুন।

## পরিবর্তন

আমরা এই শর্তাবলি হালনাগাদ করতে পারি। এই পেজের তারিখ সর্বশেষ সংস্করণ নির্দেশ করে।`,
    },
  },
  refund: {
    title: { en: "Refund policy", bn: "রিফান্ড পলিসি" },
    description: {
      en: "When you can get a refund or transfer for MYHRCRAFT courses, offline batches and certification exams.",
      bn: "MYHRCRAFT কোর্স, অফলাইন ব্যাচ ও সার্টিফিকেশন পরীক্ষার জন্য কখন রিফান্ড বা ট্রান্সফার পাবেন।",
    },
    body: {
      en: `## How to ask

Open the order in your dashboard and choose "Request a refund". Guests can contact us with their transaction ID. Our team replies after reviewing the request.

## Online courses and the 30-Day program

You can ask for a refund within 7 days of purchase if you have completed less than 20% of the content.

## Offline batches

You can ask for a full refund up to 7 days before the batch starts. After that, you can transfer your seat to a later batch or to a colleague, subject to availability.

## Certification exams

You can reschedule or ask for a refund up to 48 hours before your exam slot. Exams that have been started cannot be refunded.

## Consultancy

Advance payments and refunds follow the signed proposal for your project.

## Timing

Approved refunds go back through the original payment method. How long it takes depends on your bank or mobile wallet.`,
      bn: `## কীভাবে অনুরোধ করবেন

ড্যাশবোর্ডে অর্ডার খুলে "রিফান্ডের অনুরোধ" বেছে নিন। গেস্ট ক্রেতারা ট্রানজ্যাকশন আইডিসহ যোগাযোগ করুন। আমাদের টিম পর্যালোচনা করে উত্তর দেবে।

## অনলাইন কোর্স ও ৩০ দিনের প্রোগ্রাম

কেনার ৭ দিনের মধ্যে এবং ২০%-এর কম বিষয়বস্তু সম্পন্ন করলে রিফান্ডের অনুরোধ করতে পারবেন।

## অফলাইন ব্যাচ

ব্যাচ শুরুর ৭ দিন আগে পর্যন্ত সম্পূর্ণ রিফান্ডের অনুরোধ করা যাবে। এরপর আসন খালি থাকা সাপেক্ষে পরের ব্যাচে বা সহকর্মীর নামে ট্রান্সফার করা যাবে।

## সার্টিফিকেশন পরীক্ষা

পরীক্ষার সময়ের ৪৮ ঘণ্টা আগে পর্যন্ত সময় পরিবর্তন বা রিফান্ডের অনুরোধ করা যাবে। শুরু হওয়া পরীক্ষার রিফান্ড হবে না।

## কনসালটেন্সি

অগ্রিম ও রিফান্ড আপনার প্রকল্পের স্বাক্ষরিত প্রস্তাব অনুযায়ী হবে।

## সময়

অনুমোদিত রিফান্ড মূল পেমেন্ট মাধ্যমে ফেরত যায়। কতদিন লাগবে তা আপনার ব্যাংক বা মোবাইল ওয়ালেটের ওপর নির্ভর করে।`,
    },
  },
  "quality-policy": {
    title: { en: "Quality policy", bn: "কোয়ালিটি পলিসি" },
    description: {
      en: "How MYHRCRAFT keeps its consultancy, training and certificates accurate, fair and worth trusting.",
      bn: "MYHRCRAFT কীভাবে কনসালটেন্সি, প্রশিক্ষণ ও সনদকে নির্ভুল, ন্যায্য ও বিশ্বাসযোগ্য রাখে।",
    },
    body: {
      en: `## Accuracy

Content that refers to labour law is checked against the latest official text and shows an "updated on" date. When the law changes, we review and update the affected material.

## Fair assessment

Exams draw questions at random from a reviewed bank, with time limits enforced by our servers. Capstone projects are graded by two assessors against a published rubric.

## Certificates you can check

Every certificate has a unique ID and QR code. Anyone can confirm it on our verification page, and revoked certificates show as revoked.

## Confidentiality

Client documents and salary data are shared only with the people working on that project.

## Listening and improving

We collect feedback after courses and projects, and we review complaints and act on them.`,
      bn: `## নির্ভুলতা

শ্রম আইন সংক্রান্ত বিষয়বস্তু সর্বশেষ সরকারি পাঠের সঙ্গে মিলিয়ে দেখা হয় এবং "হালনাগাদ" তারিখ দেখানো হয়। আইন বদলালে সংশ্লিষ্ট উপকরণ পর্যালোচনা ও হালনাগাদ করা হয়।

## ন্যায্য মূল্যায়ন

পরীক্ষার প্রশ্ন পর্যালোচিত প্রশ্নব্যাংক থেকে এলোমেলোভাবে নেওয়া হয় এবং সময়সীমা আমাদের সার্ভার থেকে নিয়ন্ত্রিত হয়। ক্যাপস্টোন প্রকল্প প্রকাশিত রুব্রিক অনুযায়ী দুইজন মূল্যায়নকারী নম্বর দেন।

## যাচাইযোগ্য সনদ

প্রতিটি সনদে আলাদা আইডি ও QR কোড থাকে। যে কেউ আমাদের যাচাই পেজে তা নিশ্চিত করতে পারেন এবং প্রত্যাহার করা সনদ প্রত্যাহার করা হিসেবেই দেখায়।

## গোপনীয়তা

ক্লায়েন্টের নথি ও বেতনের তথ্য শুধু সেই প্রকল্পে কর্মরতদের মধ্যে থাকে।

## মতামত ও উন্নয়ন

কোর্স ও প্রকল্প শেষে আমরা মতামত নিই এবং অভিযোগ পর্যালোচনা করে ব্যবস্থা নিই।`,
    },
  },
};
