"use client";

import Link from "next/link";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";

// Shown when the job could not be loaded (for example the database is unreachable).
export default function JobError({ reset }) {
  return (
    <>
      <Navbar />
      <main className="page">
        <div className="panel auth-card">
          <h1>We couldn’t load this job</h1>
          <p className="muted">Please try again in a moment.</p>
          <p className="form-actions" style={{ marginTop: 16 }}>
            <button className="btn primary" onClick={reset}>Try again</button>
            <Link className="btn outline dark" href="/#jobs">See all jobs</Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
