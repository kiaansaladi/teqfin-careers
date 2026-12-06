"use client";

import { useEffect, useState } from "react";

// Share links for a job page. They open the other app's own share screen; nothing is sent by us.
export default function ShareButtons({ url, text }) {
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);
  const links = [
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: "X (Twitter)", href: `https://x.com/intent/tweet?text=${t}&url=${u}` },
    { label: "Telegram", href: `https://t.me/share/url?url=${u}&text=${t}` },
    { label: "Email", href: `mailto:?subject=${t}&body=${encodeURIComponent(`I thought you might like this job:\n\n${text}\n${url}`)}` },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Older browsers: select the text in a hidden box and copy it.
      const box = document.createElement("textarea");
      box.value = url;
      document.body.appendChild(box);
      box.select();
      document.execCommand("copy");
      box.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="share">
      {canNativeShare && (
        <button className="share-btn" onClick={() => navigator.share({ title: text, url }).catch(() => {})}>
          Share…
        </button>
      )}
      {links.map((l) => (
        <a
          key={l.label}
          className="share-btn"
          href={l.href}
          target={l.label === "Email" ? undefined : "_blank"}
          rel="noopener noreferrer"
        >
          {l.label}
        </a>
      ))}
      <button className="share-btn" onClick={copy}>{copied ? "Link copied ✓" : "Copy link"}</button>
      <p className="share-url muted" aria-live="polite">{url}</p>
    </div>
  );
}
