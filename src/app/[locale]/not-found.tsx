import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap flex-1 py-24">
      <h1 className="text-4xl">Page not found / পেজটি পাওয়া যায়নি</h1>
      <p className="lede mt-3">The page you are looking for has moved or does not exist.</p>
      <p className="lede" lang="bn">আপনি যে পেজটি খুঁজছেন তা সরানো হয়েছে অথবা নেই।</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/en" className="btn btn-primary">Go to the home page</Link>
        <Link href="/bn" className="btn btn-secondary" lang="bn">হোম পেজে যান</Link>
      </div>
    </main>
  );
}
