"use client";
import { useState } from "react";
import { CONTACT } from "@/i18n/pages";
import { useT } from "@/i18n/useT";

/** Support form. Clearly a demo until the support API exists; nothing is sent. */
export function ContactForm() {
  const { tx } = useT();
  const [topic, setTopic] = useState(0);
  const [sent, setSent] = useState(false);
  return (
    <section className="card info-card section" style={{ maxWidth: 900 }}>
      <h2 style={{ marginBottom: 8 }}>{tx(CONTACT.title)}</h2>
      <p>{tx(CONTACT.intro)}</p>
      <form
        style={{ display: "grid", gap: 16, marginTop: 20 }}
        onSubmit={(e) => {
          e.preventDefault();
          setSent(true);
          (e.target as HTMLFormElement).reset();
        }}
      >
        <div>
          <div className="eyebrow" style={{ marginBottom: 10 }}>{tx(CONTACT.topic)}</div>
          <div className="variant-row" role="radiogroup">
            {CONTACT.topics.map((tp, i) => (
              <button key={tp.en} type="button" role="radio" aria-checked={topic === i} className="variant" style={{ paddingLeft: 18, ["--cat-accent" as string]: "var(--accent)" }} onClick={() => setTopic(i)}>
                {tx(tp)}
              </button>
            ))}
          </div>
        </div>
        <label style={{ display: "grid", gap: 8 }}>
          <span className="eyebrow">{tx(CONTACT.message)}</span>
          <textarea name="message" rows={4} required style={{ font: "inherit", fontSize: 18, padding: 16, borderRadius: 16, border: "1px solid var(--border)", background: "var(--surface-strong)", color: "var(--text)" }} />
        </label>
        <p style={{ fontSize: 14 }}>{tx(CONTACT.demoNote)}</p>
        <button type="submit" className="btn btn-primary" style={{ width: "fit-content" }}>{tx(CONTACT.send)}</button>
        {sent && <p role="status" style={{ color: "var(--accent-strong)", fontWeight: 600 }}>{tx(CONTACT.thanks)}</p>}
      </form>
    </section>
  );
}
