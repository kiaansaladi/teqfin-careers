import { assistantTools } from "../lib/data";

export default function Assistant() {
  return (
    <section className="panel assistant" id="assistant" aria-labelledby="ai-title">
      <div className="panel-head col">
        <h2 id="ai-title"><span className="ai-badge">AI</span> AI Career Assistant</h2>
        <p className="muted">Your personal AI coach for UAE tech careers</p>
      </div>
      <ul className="tool-list">
        {assistantTools.map((t) => (
          <li key={t.title} className="tool">
            <div>
              <h3>{t.title}</h3>
              <p>{t.text}</p>
            </div>
            <span className="soon">Coming soon</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
