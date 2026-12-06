import Link from "next/link";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";

export default function JobNotFound() {
  return (
    <>
      <Navbar />
      <main className="page">
        <div className="panel auth-card">
          <h1>This job is no longer available</h1>
          <p className="muted">It may have been filled or taken down by the employer.</p>
          <p style={{ marginTop: 16 }}><Link className="btn primary" href="/#jobs">See all open jobs</Link></p>
        </div>
      </main>
      <Footer />
    </>
  );
}
