"use client";

// Copy and share buttons for a saved report.

import { useRef, useState } from "react";

interface Props {
  url: string;
  /** The text of the post on X. The link is added after it. */
  text: string;
}

const SHARE_LINK =
  "inline-flex h-11 items-center justify-center rounded-lg border border-field bg-surface px-5 whitespace-nowrap font-medium hover:bg-brand-soft";

export function ShareBar({ url, text }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied.");
    } catch {
      // Some browsers block the clipboard. Select the link, so one shortcut copies it.
      input.current?.select();
      setMessage("Press Ctrl+C (or Cmd+C) to copy the link.");
    }
  }

  const x = `https://x.com/intent/post?${new URLSearchParams({ text, url })}`;
  const linkedIn = `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`;

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row">
        <input
          ref={input}
          readOnly
          aria-label="Link to the report"
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="h-11 min-w-0 rounded-lg border border-field bg-surface px-3 text-ink md:flex-1"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copy}
            className="h-11 cursor-pointer whitespace-nowrap rounded-lg bg-brand px-5 font-semibold text-white hover:bg-deep"
          >
            Copy link
          </button>
          <a href={x} target="_blank" rel="noopener" className={SHARE_LINK}>
            Share on X
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a href={linkedIn} target="_blank" rel="noopener" className={SHARE_LINK}>
            Share on LinkedIn
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>
      <p role="status" className="mt-2 min-h-6 text-sm">
        {message}
      </p>
    </div>
  );
}
