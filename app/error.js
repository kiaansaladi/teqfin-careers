"use client";

import Link from "next/link";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

// Shown if a page breaks unexpectedly, instead of a blank screen.
export default function PageError({ reset }) {
  return (
    <>
      <Navbar />
      <main className="page">
        <div className="panel auth-card">
          <h1>Something went wrong</h1>
          <p className="muted">Please try again in a moment.</p>
          <p className="form-actions" style={{ marginTop: 16 }}>
            <button className="btn primary" onClick={reset}>Try again</button>
            <Link className="btn outline dark" href="/">Go to the home page</Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
