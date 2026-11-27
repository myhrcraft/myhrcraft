import { Geist_Mono, Noto_Sans_Bengali, Schibsted_Grotesk } from "next/font/google";

// Schibsted Grotesk: a sturdy editorial grotesk with real weight at display sizes. Variable, 400 to 900.
const brand = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-brand", display: "swap" });
const brandMono = Geist_Mono({ subsets: ["latin"], variable: "--font-brand-mono", display: "swap", preload: false });
// No Bengali cut in either. Not preloaded: it is 100 KB, English pages barely use it, and unicode-range fetches it only when needed.
const bengali = Noto_Sans_Bengali({ subsets: ["bengali"], variable: "--font-bengali", display: "swap", preload: false });

export const fontClasses = `${brand.variable} ${brandMono.variable} ${bengali.variable}`;
