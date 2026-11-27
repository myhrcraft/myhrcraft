import { Certificate, ListChecks, MapPin, SealCheck, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import QRCode from "qrcode";
import type { ReactNode } from "react";
import { CtaPair } from "@/components/page-cta";
import type { Locale } from "@/lib/i18n";
import { siteUrl } from "@/lib/seo";

// Every claim here is something the platform really does. Do not add "accredited" or "internationally
// recognised" unless a real body has granted it.
const COPY = {
  en: {
    title: "A certificate that proves the work",
    sub: "Its value comes from what stands behind it, and anyone can check that in seconds.",
    points: [
      { icon: SealCheck, t: "Anyone can verify it", b: "A unique ID and QR code open a public page showing the holder, course, competencies, date and status." },
      { icon: Certificate, t: "You earn it, not just attend", b: "Timed, randomised exams with the limit enforced on our server. The 30-Day route adds daily tasks and a capstone graded by two assessors." },
      { icon: ListChecks, t: "It names your skills", b: "Employers see the competencies you were assessed on, not just a course title." },
      { icon: MapPin, t: "It fits HR work in Bangladesh", b: "Assessed on labour law, recruitment, pay, settlement, performance and employee relations." },
      { icon: ShieldCheck, t: "It stays trustworthy", b: "A certificate can be revoked, and its public page says so at once." },
    ],
    primary: "See the certification exam",
    secondary: "Start with Day 1 free",
    sample: "Sample certificate. Your name and a unique ID appear on yours.",
  },
  bn: {
    title: "যে সনদ কাজের প্রমাণ দেয়",
    sub: "এর মূল্য আসে এর পেছনের যাচাই থেকে, আর যে কেউ তা কয়েক সেকেন্ডে দেখে নিতে পারেন।",
    points: [
      { icon: SealCheck, t: "যে কেউ যাচাই করতে পারেন", b: "আলাদা আইডি ও QR কোড একটি পাবলিক পেজ খোলে, যেখানে সনদধারী, কোর্স, দক্ষতা, তারিখ ও অবস্থা দেখা যায়।" },
      { icon: Certificate, t: "উপস্থিতি নয়, অর্জন করতে হয়", b: "সময়সীমাবদ্ধ, এলোমেলো প্রশ্নের পরীক্ষা, সময়সীমা আমাদের সার্ভারে নিয়ন্ত্রিত। ৩০ দিনের পথে আরও আছে দৈনিক কাজ ও দুইজন মূল্যায়নকারীর নম্বর দেওয়া ক্যাপস্টোন।" },
      { icon: ListChecks, t: "আপনার দক্ষতার নাম লেখা থাকে", b: "নিয়োগকর্তা শুধু কোর্সের নাম নয়, কোন কোন দক্ষতায় আপনাকে মূল্যায়ন করা হয়েছে তা দেখেন।" },
      { icon: MapPin, t: "বাংলাদেশের HR কাজের উপযোগী", b: "শ্রম আইন, নিয়োগ, বেতন, চূড়ান্ত নিষ্পত্তি, পারফরম্যান্স ও কর্মী সম্পর্কের ওপর মূল্যায়ন।" },
      { icon: ShieldCheck, t: "বিশ্বাসযোগ্যতা বজায় থাকে", b: "সনদ বাতিল করা যায়, আর তার পাবলিক পেজে সঙ্গে সঙ্গে তা দেখা যায়।" },
    ],
    primary: "সার্টিফিকেশন পরীক্ষা দেখুন",
    secondary: "প্রথম দিন ফ্রি দিয়ে শুরু করুন",
    sample: "নমুনা সনদ। আপনার সনদে আপনার নাম ও আলাদা আইডি থাকবে।",
  },
};

const COMPETENCIES = ["Labour law and HR compliance", "Recruitment and onboarding", "Pay, leave and settlement", "Performance management", "Employee relations"];

/** Places text at the same spot as the PDF, using its coordinates: x and y in points from the bottom left. */
function Text({ x = 80, y, size, muted, bold, right, children }: { x?: number; y: number; size: number; muted?: boolean; bold?: boolean; right?: boolean; children: ReactNode }) {
  return (
    <p
      className={`absolute whitespace-nowrap leading-none ${muted ? "text-[#56655c]" : ""} ${bold ? "font-semibold" : ""}`}
      style={{ bottom: `${(y / 595) * 100}%`, [right ? "right" : "left"]: `${((right ? 842 - x : x) / 842) * 100}%`, fontSize: `${size / 10}em` }}
    >
      {children}
    </p>
  );
}

/** A picture of the real PDF from lib/certificates.ts, at the same coordinates. Change both together. Always English, like the PDF. */
export async function CertificatePreview() {
  const qr = await QRCode.toString(`${siteUrl()}/en/verify`, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  return (
    <div className="cert-frame" lang="en" dir="ltr">
      <div className="cert" role="img" aria-label="Sample MYHRCRAFT certificate with the holder's name, course title, competencies, certificate ID and QR code">
        <div aria-hidden className="absolute inset-y-0 left-0 w-[5.226%] bg-[#14c76b]" />
        <svg aria-hidden viewBox="0 0 80 100" className="absolute left-[1.283%] top-[4.2%] w-[2.66%] fill-[#0d1a13]">
          <path d="M2 0H25L40 37L31 47L12 55Z" />
          <path d="M78 0H55L40 37L49 47L68 55Z" />
          <path d="M31 50H49L46.5 61H33.5Z" />
          <path d="M32.5 64H47.5L53 87L40 100L27 87Z" />
        </svg>
        <Text y={530} size={26} bold>MYHRCRAFT</Text>
        <Text x={802} y={536} size={11} muted bold right>CERTIFICATE</Text>
        <span className="cert-sample">SAMPLE</span>
        <Text y={462} size={14} muted>This certifies that</Text>
        <Text y={412} size={42}>Your Name Here</Text>
        <Text y={376} size={14} muted>has met the assessment standard for</Text>
        <Text y={342} size={24} bold>MYHRCRAFT Certified HR Professional</Text>
        <Text y={278} size={11} muted bold>Competencies assessed</Text>
        {COMPETENCIES.map((item, index) => (
          <Text key={item} x={index % 2 === 0 ? 80 : 420} y={254 - Math.floor(index / 2) * 22} size={13}>{item}</Text>
        ))}
        <div aria-hidden className="absolute bg-[#e2e8e4]" style={{ left: `${(80 / 842) * 100}%`, right: `${(40 / 842) * 100}%`, bottom: `${(164 / 595) * 100}%`, height: "1px" }} />
        <Text y={122} size={13} bold>Certificate ID: HC-2026-XXXXXXX</Text>
        <Text y={100} size={13}>Issued: 1 Jan 2026</Text>
        <Text y={78} size={10} muted>Verify at myhrcraft.com/en/verify/HC-2026-XXXXXXX</Text>
        <div
          aria-hidden
          className="absolute [&>svg]:size-full"
          style={{ right: `${(40 / 842) * 100}%`, bottom: `${(40 / 595) * 100}%`, width: `${(110 / 842) * 100}%`, aspectRatio: "1" }}
          dangerouslySetInnerHTML={{ __html: qr }}
        />
      </div>
    </div>
  );
}

/** The certificate, large, with the reasons it is worth having. */
export async function CertificateShowcase({ locale }: { locale: Locale }) {
  const c = COPY[locale];
  return (
    <section className="theme-dark">
      <div className="wrap section grid gap-x-8 gap-y-10 lg:grid-cols-16 lg:items-center">
        <div className="lg:col-span-6">
          <h2 className="section-title">{c.title}</h2>
          <p className="lede mt-4">{c.sub}</p>
          <ul className="mt-8 border-b border-line">
            {c.points.map(({ icon: Icon, t, b }) => (
              <li key={t} className="flex gap-4 border-t border-line py-4">
                <Icon size={24} aria-hidden className="mt-0.5 flex-none text-accent" />
                <div>
                  <h3 className="text-lg">{t}</h3>
                  <p className="mt-1 text-[0.9375rem] text-muted">{b}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <CtaPair
              locale={locale}
              primary={{ href: "/certification-exam", label: c.primary, id: "certificate_exam" }}
              secondary={{ href: "/30-day-certification/day-1", label: c.secondary, id: "certificate_day1" }}
            />
          </div>
        </div>
        {/* On phones the certificate comes first: it is the reason for the section. */}
        <figure className="max-lg:order-first lg:col-span-10">
          <CertificatePreview />
          <figcaption className="mt-3 text-sm text-muted">{c.sample}</figcaption>
        </figure>
      </div>
    </section>
  );
}
