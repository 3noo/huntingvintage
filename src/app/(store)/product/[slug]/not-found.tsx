import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-24 text-center sm:px-8">
      <h1 className="font-serif text-[2.25rem] font-normal text-ink md:text-[3rem]">
        This vintage piece could not be found
      </h1>
      <p className="mx-auto mt-4 max-w-[46ch] text-base leading-relaxed text-ink-muted">
        The link may have changed or the archival listing has been removed.
        Explore currently available one-of-one pieces in our shop.
      </p>
      <div className="mt-8">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 rounded-full bg-forest px-7 py-3.5 text-base font-medium text-card transition-colors duration-150 hover:bg-forest-hover"
        >
          <span>Browse the Archive</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
