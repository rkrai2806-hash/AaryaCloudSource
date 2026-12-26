export type Service = {
  slug: string;
  title: string;
  description: string;
  challenges: string[];
  capabilities: string[];
  outcomes: string[];
  useCases: string[];
  faq: { question: string; answer: string }[];
};

export const services: Service[] = [
  {
    slug: "infra",
    title: "Enterprise IT Infrastructure",
    description: "Plan, modernize and operate infrastructure that supports your business applications and teams.",
    challenges: ["Aging servers and fragmented infrastructure", "Recovery planning and capacity constraints"],
    capabilities: ["Infrastructure assessment and planning", "Server, virtualization and storage design", "Backup and disaster recovery planning", "Monitoring and operational support"],
    outcomes: ["Clearer infrastructure priorities", "A plan for resilience and future capacity"],
    useCases: ["Multi-site organizations reviewing server capacity", "Businesses planning infrastructure modernization"],
    faq: [{ question: "Can you help plan a phased infrastructure upgrade?", answer: "We can review the existing environment and discuss priorities, dependencies and a phased scope before a quotation." }],
  },
  {
    slug: "security",
    title: "Cybersecurity & Endpoint Protection",
    description: "Assess security requirements and plan practical controls for devices, networks and business data.",
    challenges: ["Inconsistent endpoint protection", "Limited visibility into access and security events"],
    capabilities: ["Security assessments", "Endpoint and network protection planning", "Identity and access controls", "Incident response preparation"],
    outcomes: ["A clearer view of security priorities", "Controls aligned to the agreed environment and risk profile"],
    useCases: ["Distributed teams managing employee devices", "Organizations reviewing access to business applications"],
    faq: [{ question: "Does an assessment guarantee compliance?", answer: "No. Requirements and applicable obligations need to be reviewed separately; no certification or compliance outcome is guaranteed." }],
  },
  {
    slug: "software",
    title: "Software & Application Engineering",
    description: "Design, build and support applications and integrations around your business workflows.",
    challenges: ["Manual processes and disconnected systems", "Applications that are difficult to extend"],
    capabilities: ["Requirements and application design", "Web and mobile application development", "API and system integration", "Testing and maintenance"],
    outcomes: ["A defined scope for the application", "Software designed around the agreed workflows"],
    useCases: ["A business replacing a spreadsheet-based process", "A team connecting applications through APIs"],
    faq: [{ question: "Can you integrate with an existing application?", answer: "Integration depends on the existing system, available interfaces and access. We review these during scoping." }],
  },
  {
    slug: "ai",
    title: "AI, Generative AI & Intelligent Automation",
    description: "Explore AI and automation opportunities with attention to workflow, data and human oversight.",
    challenges: ["Repetitive manual workflows", "Unclear AI use cases or data-handling requirements"],
    capabilities: ["Workflow and process assessment", "AI assistant and automation design", "Document and data processing", "Human review and integration planning"],
    outcomes: ["A prioritized automation scope", "An approach to reviewing outputs and managing data"],
    useCases: ["Teams organizing incoming requests", "Organizations evaluating document-processing workflows"],
    faq: [{ question: "Will confidential information be sent to an AI provider?", answer: "Data processing and external providers must be agreed during scoping; do not submit confidential information through an unapproved channel." }],
  },
  {
    slug: "network",
    title: "Cloud, Networking & Data Center Solutions",
    description: "Plan connectivity, cloud environments and data center infrastructure for distributed operations.",
    challenges: ["Connectivity across offices and sites", "Complex cloud and network dependencies"],
    capabilities: ["LAN, WAN and wireless planning", "Cloud migration and hosting planning", "Data center connectivity", "Network monitoring and support"],
    outcomes: ["A documented connectivity approach", "A clearer view of dependencies and capacity"],
    useCases: ["A company connecting multiple offices", "An organization planning a cloud transition"],
    faq: [{ question: "Can you work with an existing network?", answer: "Existing equipment, connectivity and support requirements are reviewed as part of the proposed scope." }],
  },
  {
    slug: "database",
    title: "Database & Data Management",
    description: "Plan database operations, migrations and data protection around application requirements.",
    challenges: ["Database performance and capacity concerns", "Unclear backup and recovery processes"],
    capabilities: ["Database design and tuning", "Backup and recovery planning", "Data migration planning", "Storage and capacity assessment"],
    outcomes: ["A plan for data availability and growth", "Visibility into migration dependencies"],
    useCases: ["An application team preparing a database migration", "An organization reviewing recovery procedures"],
    faq: [{ question: "Can a migration preserve existing records?", answer: "Data preservation and validation are part of migration planning; the detailed approach depends on the source, target and access." }],
  },
  {
    slug: "erp",
    title: "ERP & SAP Solutions",
    description: "Explore implementation support, integration and ongoing support for enterprise applications.",
    challenges: ["Disconnected business processes", "Reporting and integration requirements"],
    capabilities: ["ERP implementation support", "Application support planning", "Integration assessment", "Reporting and user training"],
    outcomes: ["A clearer view of process dependencies", "A scoped approach to implementation or support"],
    useCases: ["A business assessing ERP integration", "A team planning application support"],
    faq: [{ question: "Do you provide ERP licensing?", answer: "Licensing and procurement needs can be discussed during scoping and are subject to a separate quotation." }],
  },
  {
    slug: "managed",
    title: "Managed IT Services & AMC",
    description: "Scope ongoing IT operations, maintenance and support around your environment.",
    challenges: ["Recurring support requests", "Limited visibility into assets and maintenance"],
    capabilities: ["Service desk and incident handling", "Monitoring and maintenance planning", "Patch and asset management", "Service reporting"],
    outcomes: ["Defined support responsibilities", "A service scope and escalation approach"],
    useCases: ["An organization seeking day-to-day IT support", "A business reviewing annual maintenance requirements"],
    faq: [{ question: "What is included in an AMC?", answer: "Coverage, response targets, exclusions and pricing are agreed in the service proposal; they are not fixed on this page." }],
  },
  {
    slug: "procurement",
    title: "IT Hardware & Software Procurement",
    description: "Discuss hardware and software sourcing based on operational and technical requirements.",
    challenges: ["Selecting equipment for varied workloads", "Coordinating licensing and warranty requirements"],
    capabilities: ["Requirements-based sourcing", "Hardware and software procurement", "Installation planning", "Warranty and vendor coordination"],
    outcomes: ["A documented purchasing scope", "Specifications reviewed against the intended use"],
    useCases: ["An office planning device procurement", "A team assessing server or network equipment"],
    faq: [{ question: "How do I request a quotation?", answer: "Share the quantities, specifications, delivery location and any installation requirements through the enquiry form." }],
  },
  {
    slug: "contactcenter",
    title: "Contact Center & Unified Communication",
    description: "Plan communication and support workflows for customer-facing and internal teams.",
    challenges: ["Inconsistent call routing", "Fragmented helpdesk and communication workflows"],
    capabilities: ["Contact center planning", "IVR and call routing", "Helpdesk and ticketing setup", "Reporting and integration assessment"],
    outcomes: ["Defined communication workflows", "A clearer support and reporting scope"],
    useCases: ["A customer service team reviewing call routing", "An organization setting up an IT helpdesk"],
    faq: [{ question: "Can the solution connect to our CRM?", answer: "Integration depends on the selected platform and available interfaces; feasibility is reviewed during scoping." }],
  },
  {
    slug: "cctv",
    title: "CCTV & Integrated Security Solutions",
    description: "Plan surveillance and physical-security systems with attention to connectivity and storage.",
    challenges: ["Limited visibility across sites", "Storage and network capacity for surveillance"],
    capabilities: ["CCTV design and installation planning", "Access control", "Monitoring and storage assessment", "Maintenance and support"],
    outcomes: ["A scoped site-security design", "Clarity on storage, network and maintenance requirements"],
    useCases: ["An organization reviewing office surveillance", "A multi-site business planning access control"],
    faq: [{ question: "What information is needed for a CCTV proposal?", answer: "Site locations, coverage areas, retention needs and existing infrastructure help define the scope." }],
  },
  {
    slug: "staffing",
    title: "IT Manpower & Technology Staffing",
    description: "Discuss technology skills and engagement models for teams and projects.",
    challenges: ["Specialist skills gaps", "Changing project and staffing needs"],
    capabilities: ["Technology staffing requirements", "Contract and full-time engagement planning", "Project-based specialists", "Administrator-reviewed talent matching"],
    outcomes: ["A defined skills and engagement brief", "A scoped approach to finding suitable professionals"],
    useCases: ["A team looking for a project specialist", "An organization seeking infrastructure or software skills"],
    faq: [{ question: "Which engagement models can be discussed?", answer: "Project-based, contract, part-time and full-time requirements can be discussed; availability depends on the specific role." }],
  },
];

export function getService(slug: string) {
  return services.find((service) => service.slug === slug);
}
