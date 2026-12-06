import Link from "next/link";

export default function Footer() {
  return (
    <footer className="footer" id="footer">
      <div className="employers-strip">
        <strong>TEQFIN Careers</strong>
        <Link href="/#jobs">Jobs</Link>
        <Link href="/companies">Companies</Link>
        <Link href="/certifications">Certifications</Link>
        <Link href="/resources">Resources</Link>
        <Link href="/?visa=1#jobs">UAE Visa Jobs</Link>
      </div>
      <p className="muted">
        Jobs are hand-picked by the TEQFIN team from employers’ own postings. Always check details with the employer before you apply.
      </p>
    </footer>
  );
}
