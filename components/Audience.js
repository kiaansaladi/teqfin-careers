import Link from "next/link";

export default function Audience() {
  return (
    <div className="audience">
      <section className="panel" id="seekers" aria-labelledby="seeker-title">
        <h2 id="seeker-title">For Job Seekers</h2>
        <ul className="checks">
          <li>Create a professional profile</li>
          <li>Get AI-enabled job recommendations</li>
          <li>Access UAE hiring insights</li>
        </ul>
        <Link className="btn outline small dark" href="/signup">Register as Job Seeker</Link>
      </section>

      <section className="panel" id="employers" aria-labelledby="employer-title">
        <h2 id="employer-title">For Employers</h2>
        <ul className="checks">
          <li>Post jobs to a targeted tech talent pool</li>
          <li>Use AI to screen and shortlist candidates</li>
          <li>Access domain-skilled talent</li>
        </ul>
        <button className="btn outline small dark" disabled>Register as Employer (coming soon)</button>
      </section>
    </div>
  );
}
