import React from "react";
import { Reveal } from "@/components/store/Reveal";

const STEPS = [
  {
    step: "1",
    title: "Choose your piece",
    description:
      "Every garment is an individual vintage find with clear measurements and condition notes. Once claimed, it never restocks.",
  },
  {
    step: "2",
    title: "Order Cash on Delivery",
    description:
      "Leave your name, WhatsApp number, and delivery address at checkout. No customer account or bank card is needed.",
  },
  {
    step: "3",
    title: "Confirm on WhatsApp",
    description:
      "Your piece is reserved immediately while our team sends a quick WhatsApp message to confirm your order before dispatch.",
  },
  {
    step: "4",
    title: "Delivered across Albania",
    description:
      "Receive your parcel at your doorstep and pay in Albanian Lekë upon delivery (Pagesë në Dorëzim).",
  },
];

export function HowItWorks() {
  return (
    <section className="border-y border-hairline bg-surface">
      <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 sm:py-20 md:py-24">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="font-serif text-[1.75rem] font-normal leading-tight text-ink sm:text-[1.85rem] md:text-[2.35rem]">
              How ordering works
            </h2>
            <p className="max-w-[44ch] text-sm leading-relaxed text-ink-muted sm:text-base">
              Simple local ordering built for unique vintage finds, from
              reservation to doorstep delivery.
            </p>
          </div>
        </Reveal>

        <ol className="mt-10 grid grid-cols-1 gap-8 border-t border-hairline pt-8 sm:mt-12 sm:grid-cols-2 sm:pt-10 lg:grid-cols-4 lg:gap-10">
          {STEPS.map((item, idx) => (
            <li key={item.step}>
              <Reveal delayMs={idx * 65} className="flex flex-col">
                <span className="text-sm font-semibold tabular-nums text-forest">
                  Step {item.step}
                </span>
                <h3 className="mt-2.5 text-base font-semibold text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
                  {item.description}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
