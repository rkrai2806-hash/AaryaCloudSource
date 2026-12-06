export const INDUSTRIES = [
  "Hospital / Healthcare",
  "Oil & Gas",
  "Manufacturing",
  "Hotels & Hospitality",
  "Schools & Education",
] as const;

export const DOMAINS = [
  "Custom Software",
  "Mobile App",
  "ERP",
  "Data Center / Networking",
  "Hardware",
  "Cybersecurity / VAPT Audit",
] as const;

export const MASTERY_OPTIONS = [
  "Cloud",
  "Cybersecurity",
  "Cisco / Networking",
  "Full-Stack",
  "ERP",
  "Hardware",
] as const;

export const WORK_MODES = [
  "Full-Time",
  "Weekends Only",
  "After-Hours / On-Call",
] as const;

export type Industry = (typeof INDUSTRIES)[number];
export type Domain = (typeof DOMAINS)[number];
export type Mastery = (typeof MASTERY_OPTIONS)[number];
export type WorkMode = (typeof WORK_MODES)[number];

export type Engineer = {
  id: string;
  name: string;
  mastery: Mastery;
  experience: number;
  workMode: WorkMode;
};

export type Ticket = {
  id: string;
  title: string;
  location: string;
  industry: Industry;
  domain: Domain;
  budget: string;
  age: string;
  fresh?: boolean;
};

export const INITIAL_ENGINEERS: Engineer[] = [
  { id: "eng-1", name: "Rahul S.", mastery: "Cybersecurity", experience: 9, workMode: "Weekends Only" },
  { id: "eng-2", name: "Priya N.", mastery: "ERP", experience: 11, workMode: "Full-Time" },
  { id: "eng-3", name: "Ankit M.", mastery: "Cisco / Networking", experience: 8, workMode: "After-Hours / On-Call" },
  { id: "eng-4", name: "Meera K.", mastery: "Full-Stack", experience: 7, workMode: "Full-Time" },
  { id: "eng-5", name: "Vikram D.", mastery: "Hardware", experience: 12, workMode: "Weekends Only" },
  { id: "eng-6", name: "Sana A.", mastery: "Cloud", experience: 6, workMode: "Full-Time" },
  { id: "eng-7", name: "Arjun P.", mastery: "Cybersecurity", experience: 10, workMode: "Full-Time" },
];

export const INITIAL_TICKETS: Ticket[] = [
  {
    id: "AC-1041",
    title: "Oil & Gas SCADA Security Audit",
    location: "Abu Dhabi, UAE",
    industry: "Oil & Gas",
    domain: "Cybersecurity / VAPT Audit",
    budget: "$38,500",
    age: "12 min ago",
  },
  {
    id: "AC-1040",
    title: "Multi-Specialty Hospital ERP & Endpoint Security",
    location: "Bengaluru, India",
    industry: "Hospital / Healthcare",
    domain: "ERP",
    budget: "$61,200",
    age: "47 min ago",
  },
];

export const COMPLIANCE: Record<Industry, string[]> = {
  "Hospital / Healthcare": [
    "HIPAA PHI safeguards",
    "ISO 27001 Annex A controls",
    "Endpoint encryption & audit logs",
  ],
  "Oil & Gas": [
    "IEC 62443 (OT/SCADA)",
    "ISO 27001 / NIST CSF",
    "Network segmentation review",
  ],
  Manufacturing: [
    "ISO 27001",
    "IEC 62443 (Industrial)",
    "Supply-chain risk checks",
  ],
  "Hotels & Hospitality": [
    "PCI-DSS (payments)",
    "GDPR guest data",
    "ISO 27001",
  ],
  "Schools & Education": [
    "Student data privacy (FERPA/GDPR)",
    "ISO 27001",
    "Content & access controls",
  ],
};

export const SCOPES: Record<Domain, string[]> = {
  "Custom Software": [
    "Discovery & architecture",
    "Secure SDLC build sprints",
    "QA, load & security testing",
    "Cloud deployment & handover",
  ],
  "Mobile App": [
    "UX prototyping",
    "iOS/Android build",
    "API & backend integration",
    "Store release & monitoring",
  ],
  ERP: [
    "Process mapping & gap analysis",
    "Module configuration & data migration",
    "Role-based access & integrations",
    "UAT, training & go-live",
  ],
  "Data Center / Networking": [
    "Infrastructure audit",
    "Topology & redundancy design",
    "Install, configure & harden",
    "Failover testing & documentation",
  ],
  Hardware: [
    "Requirement & vendor shortlist",
    "Procurement & staging",
    "On-site installation",
    "Warranty & AMC setup",
  ],
  "Cybersecurity / VAPT Audit": [
    "Asset discovery & threat modelling",
    "Vulnerability assessment & penetration test",
    "Remediation roadmap",
    "Re-test & compliance sign-off",
  ],
};
