export const divisions = [
  {
    slug: "enterprise",
    title: "Enterprise Technology Services",
    description: "Plan, implement and support the technology foundations that connect your people and business.",
    outcomes: ["Define priorities across infrastructure, security and operations.", "Scope practical technology work against your business requirements."],
    services: ["infra", "security", "network", "database", "erp", "managed", "procurement", "contactcenter", "cctv"],
  },
  {
    slug: "software",
    title: "AI & Software Products",
    description: "Explore application engineering and intelligent automation for business workflows.",
    outcomes: ["Translate operational needs into a defined application or automation scope.", "Consider data handling and human oversight from the outset."],
    services: ["software", "ai"],
  },
  {
    slug: "talent",
    title: "Technology Talent Network",
    description: "Discuss technology skills and engagement models for your projects and teams.",
    outcomes: ["Describe the skills, working arrangements and timelines your team needs.", "Explore project-based, contract and other engagement models."],
    services: ["staffing"],
  },
] as const;

export function getDivision(slug: string) {
  return divisions.find((division) => division.slug === slug);
}
