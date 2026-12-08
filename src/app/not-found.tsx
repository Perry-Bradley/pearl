import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Page Not Found | Pearl Reserves" },
  robots: { index: false, follow: false },
};

export default function NotFoundPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 py-28 text-center space-y-6">
      <p className="text-[11px] tracking-[0.22em] uppercase text-[#8c6e3b] font-semibold">404 Error</p>
      <h1 className="display-title text-5xl sm:text-6xl">This page could not be found</h1>
      <p className="text-sm sm:text-base text-[#5d5c57] max-w-lg mx-auto">
        The pearl page or creation you requested could not be found. Explore our primary origins or editorial buying guides below.
      </p>
      <div className="flex flex-wrap justify-center gap-4 pt-2">
        <Link href="/" className="btn btn-dark">
          Return Home
        </Link>
        <Link href="/collections/akoya-pearls/" className="btn btn-outline">
          Akoya Collection
        </Link>
        <Link href="/guides/" className="btn btn-outline">
          Buying Guides
        </Link>
      </div>
    </div>
  );
}
