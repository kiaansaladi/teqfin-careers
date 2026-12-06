import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { certifications } from "../../lib/content";

export const metadata = { title: "Certifications | TEQFIN Careers" };

export default function Certifications() {
  return (
    <>
      <Navbar />
      <main className="page wide">
        <h1 className="page-title">Certifications UAE tech employers ask for</h1>
        <p className="muted lead">
          Well-known certifications that often appear in IT, cybersecurity and FinTech job ads in the UAE and GCC.
          Each link goes to the official certifying body.
        </p>
        {certifications.map((group) => (
          <section key={group.area} className="cert-group">
            <h2>{group.area}</h2>
            <ul className="card-grid">
              {group.items.map((c) => (
                <li key={c.name} className="panel cert">
                  <h3>{c.name}</h3>
                  <p className="muted">{c.by} · {c.level}</p>
                  <p>{c.why}</p>
                  <a href={c.url} target="_blank" rel="noopener noreferrer">Official page ↗</a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <Footer />
    </>
  );
}
