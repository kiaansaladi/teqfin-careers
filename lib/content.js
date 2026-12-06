// Static content for the Certifications and Resources pages.
// Edit this file to add or change entries.

export const certifications = [
  {
    area: "Cybersecurity",
    items: [
      { name: "CompTIA Security+", by: "CompTIA", level: "Entry level", why: "Common first certification for SOC analyst and security support roles.", url: "https://www.comptia.org/certifications/security" },
      { name: "Certified Ethical Hacker (CEH)", by: "EC-Council", level: "Intermediate", why: "Often listed in security analyst and ethical hacking job ads.", url: "https://www.eccouncil.org/train-certify/certified-ethical-hacker-ceh/" },
      { name: "OSCP", by: "OffSec", level: "Advanced, hands-on", why: "A respected practical exam for penetration testers.", url: "https://www.offsec.com/courses/pen-200/" },
      { name: "CISSP", by: "ISC2", level: "Advanced (needs 5 years’ experience)", why: "Asked for in senior security engineer, architect and manager roles.", url: "https://www.isc2.org/certifications/cissp" },
    ],
  },
  {
    area: "IT Governance, Risk & Compliance",
    items: [
      { name: "CISA", by: "ISACA", level: "Intermediate", why: "The standard for IT audit roles in banks and audit firms.", url: "https://www.isaca.org/credentialing/cisa" },
      { name: "CISM", by: "ISACA", level: "Advanced", why: "For security managers and GRC leads.", url: "https://www.isaca.org/credentialing/cism" },
      { name: "ISO/IEC 27001 Lead Implementer / Lead Auditor", by: "Accredited training bodies, e.g. PECB", level: "Intermediate", why: "Useful for ISO 27001 and UAE IA/NESA compliance projects.", url: "https://pecb.com/" },
    ],
  },
  {
    area: "Cloud & DevOps",
    items: [
      { name: "AWS Certified Security – Specialty", by: "Amazon Web Services", level: "Advanced", why: "For cloud security engineers working on AWS.", url: "https://aws.amazon.com/certification/certified-security-specialty/" },
      { name: "Microsoft Azure Administrator (AZ-104)", by: "Microsoft", level: "Intermediate", why: "For engineers running systems on Microsoft Azure.", url: "https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/" },
      { name: "Certified Kubernetes Administrator (CKA)", by: "The Linux Foundation / CNCF", level: "Intermediate, hands-on", why: "For DevOps and platform engineering roles.", url: "https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/" },
    ],
  },
  {
    area: "FinTech, AI & Data",
    items: [
      { name: "PCI Professional (PCIP)", by: "PCI Security Standards Council", level: "Intermediate", why: "For payments security and compliance roles.", url: "https://www.pcisecuritystandards.org/" },
      { name: "Google Cloud Professional Data Engineer", by: "Google Cloud", level: "Advanced", why: "For data engineering roles building data pipelines.", url: "https://cloud.google.com/learn/certification/data-engineer" },
    ],
  },
];

export const resources = [
  {
    title: "UAE work visa basics",
    points: [
      "Your employer normally applies for your work permit and residence visa.",
      "You will usually need a valid passport, a medical fitness test and an Emirates ID.",
      "Look for “Visa sponsored” on jobs here, or use the UAE Visa Jobs filter.",
    ],
    links: [
      { label: "Visa and Emirates ID (UAE government portal)", url: "https://u.ae/en/information-and-services/visa-and-emirates-id" },
      { label: "Ministry of Human Resources and Emiratisation", url: "https://www.mohre.gov.ae/" },
    ],
  },
  {
    title: "Writing a UAE-ready tech CV",
    points: [
      "Keep it to two pages, with your most recent role first.",
      "Use the same keywords as the job ad (tools, frameworks, standards).",
      "List certifications near the top, with the year earned.",
      "Add your current location, visa status and notice period.",
    ],
  },
  {
    title: "Avoid job scams",
    points: [
      "Never pay a fee to get a job offer or a work visa.",
      "Be careful with offers that come only through WhatsApp or a personal email.",
      "Check the company’s official website before sharing passport details.",
    ],
  },
  {
    title: "Before you apply",
    points: [
      "Read the full job details and check you meet the must-have skills.",
      "Tailor your CV to the role.",
      "Save jobs you like, so you can find them later under My account.",
    ],
  },
];
