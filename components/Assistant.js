import Link from "next/link";
import { assistantTools } from "../lib/data";

export default function Assistant() {
  return (
    <section className="panel assistant" id="assistant" aria-labelledby="ai-title">
      <div className="panel-head col">
        <h2 id="ai-title">Career tools</h2>
        <p className="muted">Resume, job fit and certification help for UAE tech roles</p>
      </div>
      <ul className="tool-list">
        {assistantTools.map((t) => (
          <li key={t.title}>
            <Link className="tool" href={`/ai-tools?tool=${t.id}`}>
              <div>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </div>
              <svg className="tool-chev" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
