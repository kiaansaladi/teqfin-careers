import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { supabase } from "../../lib/supabase";
import { certifications as builtIn } from "../../lib/content";

export const metadata = { title: "Certifications | TEQFIN Careers" };

// Admins edit this list in Team dashboard → Certifications, so always show the latest.
export const dynamic = "force-dynamic";

// [{ area, items: [{ name, by, level, why, url }] }], or the built-in list until the database table exists.
async function loadGroups() {
  if (!supabase) return builtIn;
  const { data, error } = await supabase
    .from("certifications")
    .select("id, name, area, issuer, level, why, url, sort_order")
    .eq("show_on_page", true)
    .order("id");
  if (error || !data) {
    if (error) console.error("Could not load certifications:", error.message);
    return builtIn;
  }
  const groups = [];
  const byArea = new Map();
  for (const c of data) {
    if (!byArea.has(c.area)) {
      const g = { area: c.area, items: [] };
      byArea.set(c.area, g);
      groups.push(g);
    }
    byArea.get(c.area).items.push({ name: c.name, by: c.issuer, level: c.level, why: c.why, url: c.url, sort: c.sort_order });
  }
  groups.forEach((g) => g.items.sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name)));
  return groups;
}

export default async function Certifications() {
  const groups = await loadGroups();
  return (
    <>
      <Navbar />
      <main className="page wide">
        <h1 className="page-title">Certifications UAE tech employers ask for</h1>
        <p className="muted lead">
          Well-known certifications that often appear in IT, cybersecurity and FinTech job ads in the UAE and GCC.
          Each link goes to the official certifying body.
        </p>
        {groups.length === 0 && <p className="notice">No certifications listed yet.</p>}
        {groups.map((group) => (
          <section key={group.area} className="cert-group">
            <h2>{group.area}</h2>
            <ul className="card-grid">
              {group.items.map((c) => (
                <li key={c.name} className="panel cert">
                  <h3>{c.name}</h3>
                  {(c.by || c.level) && <p className="muted">{[c.by, c.level].filter(Boolean).join(" · ")}</p>}
                  {c.why && <p>{c.why}</p>}
                  {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer">Official page ↗</a>}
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
