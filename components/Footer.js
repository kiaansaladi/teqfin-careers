import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer" id="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link href="/" className="footer-logo" aria-label="TEQFIN Careers home">
            <span className="brand-mark" aria-hidden="true">T</span>
            <span><strong>TEQFIN</strong> Careers</span>
          </Link>
          <p>Hand-picked IT, cybersecurity and FinTech jobs in the UAE and GCC.</p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <Link href="/#jobs">Jobs</Link>
          <Link href="/companies">Companies</Link>
          <Link href="/certifications">Certifications</Link>
          <Link href="/ai-tools">AI Career Tools</Link>
          <Link href="/resources">Resources</Link>
          <Link href="/?visa=1#jobs">UAE Visa Jobs</Link>
        </nav>
      </div>
      <p className="footer-note">
        Jobs are hand-picked by the TEQFIN team from employers’ own postings. Always check details with the employer before you apply.
      </p>
    </footer>
  );
}
