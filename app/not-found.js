import Link from "next/link";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

export const metadata = { title: "Page not found | TEQFIN Careers" };

// Shown for any address that does not exist on the site.
export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="page">
        <div className="panel auth-card">
          <h1>We couldn’t find that page</h1>
          <p className="muted">The link may be old or mistyped. The jobs are still here.</p>
          <p className="form-actions" style={{ marginTop: 16 }}>
            <Link className="btn primary" href="/#jobs">See all open jobs</Link>
            <Link className="btn outline dark" href="/">Go to the home page</Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
