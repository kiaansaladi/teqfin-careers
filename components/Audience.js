import Link from "next/link";

export default function Audience() {
  return (
    <div className="audience">
      <section className="panel" id="seekers" aria-labelledby="seeker-title">
        <h2 id="seeker-title">For Job Seekers</h2>
        <ul className="checks">
          <li>Create a free account</li>
          <li>Save jobs and apply with your CV</li>
          <li>Follow your applications in one place</li>
        </ul>
        <Link className="btn outline small dark" href="/signup">Register as Job Seeker</Link>
      </section>

      <section className="panel" id="curated" aria-labelledby="curated-title">
        <h2 id="curated-title">Every job hand-picked</h2>
        <ul className="checks">
          <li>Our team finds roles from UAE and GCC employers</li>
          <li>Only IT, cybersecurity and FinTech roles</li>
          <li>Checked before it goes live, so no spam or fake ads</li>
        </ul>
        <Link className="btn outline small dark" href="/companies">See companies hiring</Link>
      </section>
    </div>
  );
}
