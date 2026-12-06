import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { resources } from "../../lib/content";

export const metadata = { title: "Resources | TEQFIN Careers" };

export default function Resources() {
  return (
    <>
      <Navbar />
      <main className="page wide">
        <h1 className="page-title">Resources for tech job seekers in the UAE</h1>
        <p className="muted lead">Practical guides and official links. Always check official government sites for the latest rules.</p>
        <ul className="card-grid">
          {resources.map((r) => (
            <li key={r.title} className="panel cert">
              <h3>{r.title}</h3>
              {r.points && (
                <ul className="checks">
                  {r.points.map((p) => <li key={p}>{p}</li>)}
                </ul>
              )}
              {r.text && <p>{r.text}</p>}
              {r.links?.map((l) => (
                <p key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a></p>
              ))}
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </>
  );
}
