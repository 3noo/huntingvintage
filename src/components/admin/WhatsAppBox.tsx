"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, MessageCircle, RotateCcw } from "lucide-react";
import {
  buildWhatsAppConfirmationMessage,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";
import type { OrderWithItems } from "@/types";

interface WhatsAppBoxProps {
  order: OrderWithItems;
}

export function WhatsAppBox({ order }: WhatsAppBoxProps) {
  const [origin, setOrigin] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location?.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const defaultMessage = useMemo(
    () => buildWhatsAppConfirmationMessage(order, origin || undefined),
    [order, origin]
  );

  const [message, setMessage] = useState<string>(defaultMessage);
  const [hasCustomEdit, setHasCustomEdit] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sync generated message once window.location.origin resolves or order changes,
  // unless the owner has already customized the text.
  useEffect(() => {
    if (!hasCustomEdit) {
      setMessage(defaultMessage);
    }
  }, [defaultMessage, hasCustomEdit]);

  const whatsAppHref = useMemo(() => {
    const baseUrl = buildWhatsAppUrl(order, origin || undefined);
    if (!hasCustomEdit) {
      return baseUrl;
    }
    const baseWithoutQuery = baseUrl.split("?")[0];
    return `${baseWithoutQuery}?text=${encodeURIComponent(message)}`;
  }, [order, origin, hasCustomEdit, message]);

  async function handleCopy() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(message);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = message;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  function handleReset() {
    setMessage(defaultMessage);
    setHasCustomEdit(false);
  }

  return (
    <div className="bg-[#EAE5DC]/65 border-t border-hairline px-4 sm:px-6 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-forest shrink-0" aria-hidden="true" />
          <h4 className="text-sm font-semibold text-ink">
            WhatsApp confirmation message
          </h4>
        </div>

        {hasCustomEdit && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-[13px] text-ink-muted hover:text-ink transition-colors duration-200"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset text</span>
          </button>
        )}
      </div>

      <label htmlFor={`wa-msg-${order.id}`} className="sr-only">
        Albanian WhatsApp confirmation message for {order.order_code}
      </label>
      <textarea
        id={`wa-msg-${order.id}`}
        value={message}
        onChange={(e) => {
          setMessage(e.target.value);
          setHasCustomEdit(e.target.value !== defaultMessage);
        }}
        rows={10}
        className="w-full rounded-sm border border-hairline bg-card px-3.5 py-2.5 text-sm text-ink leading-relaxed focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200 resize-y"
      />

      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <a
          href={whatsAppHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-sm bg-forest text-card hover:bg-forest-hover transition-colors duration-200"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>Hap në WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-sm border border-hairline bg-card text-ink hover:bg-canvas transition-colors duration-200"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-forest" aria-hidden="true" />
              <span className="text-forest">U kopjua!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 text-ink-muted" aria-hidden="true" />
              <span>Kopjo për WhatsApp</span>
            </>
          )}
        </button>

        <span className="text-[13px] text-ink-muted ml-auto hidden sm:inline">
          Edits update the WhatsApp link automatically
        </span>
      </div>
    </div>
  );
}
