import Link from "next/link";

export default function Audience() {
  return (
    <div className="audience">
      <section className="panel" id="seekers" aria-labelledby="seeker-title">
        <h2 id="seeker-title">For job seekers</h2>
        <p className="panel-text">Create a free account to save jobs, apply with your CV and follow every application in one place.</p>
        <Link className="btn outline small dark" href="/signup">Create a free account</Link>
      </section>

      <section className="panel" id="employers" aria-labelledby="employers-title">
        <h2 id="employers-title">Companies hiring</h2>
        <p className="panel-text">IT, cybersecurity and FinTech employers across the UAE and GCC, with their open roles.</p>
        <Link className="btn outline small dark" href="/companies">See companies hiring</Link>
      </section>
    </div>
  );
}
