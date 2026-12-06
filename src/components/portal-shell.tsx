"use client";

import { motion } from "framer-motion";
import {
  Check,
  CircleDollarSign,
  FileText,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ClientWorkspace, type TicketSubmission } from "@/components/client-workspace";
import { CommandCenter } from "@/components/command-center";
import { NdaDialog, type NdaSignature } from "@/components/nda-dialog";
import { TalentHub } from "@/components/talent-hub";
import { Badge } from "@/components/ui/primitives";
import { apiRequest, ApiError } from "@/lib/api-client";
import {
  INITIAL_ENGINEERS,
  INITIAL_TICKETS,
  type Engineer,
  type Mastery,
  type Ticket,
} from "@/lib/portal-data";

type SessionUser = {
  id: string;
  email: string;
  name: string;
  organization: string | null;
  role: "CLIENT" | "ENGINEER" | "ADMIN";
};
type ApiTicket = {
  id: string;
  reference: string;
  title: string;
  description: string;
  industry: Ticket["industry"];
  domain: Ticket["domain"];
  location: string;
  budgetCents: number;
  createdAt: string;
};
type ApiEngineer = {
  id: string;
  mastery: Mastery;
  experience: number;
  workMode: Engineer["workMode"];
  user: { name: string };
};
type ApiEnvelope<T> = { data: T };

const TABS = [
  { label: "Client Portal", mobileLabel: "Client", accessibleLabel: "Client AI Portal", icon: Sparkles },
  { label: "Talent Hub", mobileLabel: "Talent", accessibleLabel: "IT Talent Hub", icon: UsersRound },
  { label: "Command Center", mobileLabel: "Team", accessibleLabel: "Aaryacloud Command Center", icon: TerminalSquare },
];

const TRUST_POINTS = [
  {
    icon: LockKeyhole,
    title: "Certified infrastructure",
    detail: "ISO 27001 & SOC 2 Type II",
  },
  {
    icon: FileText,
    title: "Confidential by default",
    detail: "Mutual NDA before project details",
  },
  {
    icon: CircleDollarSign,
    title: "Milestone protection",
    detail: "Escrow release on approval",
  },
];

const PAGE_INTRO = [
  {
    eyebrow: "CLIENT SERVICES",
    title: "Enterprise technology, delivered with confidence.",
    description:
      "Share a requirement securely. Get a clear technical scope, timeline and milestone quote.",
  },
  {
    eyebrow: "VETTED IT TALENT",
    title: "Build your next opportunity.",
    description:
      "Create a verified profile and connect with secure, milestone-funded projects.",
  },
  {
    eyebrow: "OPERATIONS",
    title: "A clear view of every engagement.",
    description:
      "Review project requests, match vetted specialists and coordinate next steps.",
  },
];

export function PortalShell() {
  const [activeTab, setActiveTab] = useState(0);
  const [nda, setNda] = useState<NdaSignature | null>(null);
  const [ndaOpen, setNdaOpen] = useState(false);
  const [tickets, setTickets] = useState(INITIAL_TICKETS);
  const [engineers, setEngineers] = useState(INITIAL_ENGINEERS);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [backendNotice, setBackendNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let authenticated = false;
    const loadWorkspace = async () => {
      try {
        const { data } = await apiRequest<ApiEnvelope<{ user: SessionUser }>>(
          "/auth/me",
        );
        if (!active) return;
        setSessionUser(data.user);
        authenticated = true;

        const requests: Promise<unknown>[] = [
          apiRequest<ApiEnvelope<{ ndas: { signerName: string; organization: string; signedAt: string }[] }>>(
            "/ndas/me",
          ).then(({ data: ndaData }) => {
            const latest = ndaData.ndas[0];
            if (active && latest) {
              setNda({
                name: latest.signerName,
                organization: latest.organization,
                signedAt: latest.signedAt,
              });
            }
          }),
          apiRequest<ApiEnvelope<{ engineers: ApiEngineer[] }>>(
            "/engineers?verified=true&page=1&pageSize=100",
          ).then(({ data: engineerData }) => {
            if (active) {
              setEngineers(
                engineerData.engineers.map((engineer) => ({
                  id: engineer.id,
                  name: engineer.user.name,
                  mastery: engineer.mastery,
                  experience: engineer.experience,
                  workMode: engineer.workMode,
                })),
              );
            }
          }),
        ];
        if (data.user.role === "CLIENT" || data.user.role === "ADMIN") {
          requests.push(
            apiRequest<ApiEnvelope<{ tickets: ApiTicket[] }>>(
              "/tickets?page=1&pageSize=100",
            ).then(({ data: ticketData }) => {
              if (active) {
                setTickets(
                  ticketData.tickets.map((ticket) => ({
                    id: ticket.reference,
                    title: ticket.title,
                    location: ticket.location,
                    industry: ticket.industry,
                    domain: ticket.domain,
                    budget: `$${(ticket.budgetCents / 100).toLocaleString("en-US")}`,
                    age: new Date(ticket.createdAt).toLocaleDateString(),
                  })),
                );
              }
            }),
          );
        } else {
          setTickets([]);
        }
        await Promise.all(requests);
        if (active) setBackendNotice(null);
      } catch (error) {
        if (!active) return;
        if (!authenticated) {
          setBackendNotice(null);
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          setSessionUser(null);
          setBackendNotice(null);
          return;
        }
        setBackendNotice(
          "Account API unavailable. Signed-out prototype actions are demo-only and won’t persist.",
        );
      }
    };
    void loadWorkspace();
    return () => {
      active = false;
    };
  }, []);

  const addTicket = async (
    ticket: Ticket,
    details: TicketSubmission,
  ): Promise<void> => {
    if (sessionUser) {
      if (sessionUser.role !== "CLIENT" && sessionUser.role !== "ADMIN") {
        throw new Error("Sign in with a client account to submit a project request.");
      }
      const { data } = await apiRequest<ApiEnvelope<{ ticket: ApiTicket }>>(
        "/tickets",
        {
          method: "POST",
          body: JSON.stringify({
            title: ticket.title,
            description: details.description,
            industry: ticket.industry,
            domain: ticket.domain,
            location: ticket.location,
            budgetCents: details.budgetCents,
            estimateWeeks: details.estimateWeeks,
          }),
        },
      );
      setTickets((current) => [
        {
          id: data.ticket.reference,
          title: data.ticket.title,
          location: data.ticket.location,
          industry: data.ticket.industry,
          domain: data.ticket.domain,
          budget: `$${(data.ticket.budgetCents / 100).toLocaleString("en-US")}`,
          age: "just now",
          fresh: true,
        },
        ...current,
      ]);
      return;
    }
    setTickets((current) => [ticket, ...current]);
  };

  const addEngineer = async (engineer: Engineer): Promise<void> => {
    if (sessionUser) {
      if (sessionUser.role !== "ENGINEER") {
        throw new Error("Create an IT professional account to submit a talent profile.");
      }
      await apiRequest("/engineers/me", {
        method: "PUT",
        body: JSON.stringify({
          mastery: engineer.mastery,
          experience: engineer.experience,
          workMode: engineer.workMode,
          ndaPledged: true,
        }),
      });
    }
    setEngineers((current) => [engineer, ...current]);
  };

  const signNda = async (signature: NdaSignature) => {
    if (sessionUser) {
      await apiRequest("/ndas", {
        method: "POST",
        body: JSON.stringify({
          signerName: signature.name,
          organization: signature.organization,
          accepted: true,
        }),
      });
    }
    setNda(signature);
  };

  const sendInvite = async (ticketId: string, engineerProfileId: string) => {
    if (sessionUser) {
      if (sessionUser.role !== "ADMIN") {
        throw new Error("Only command center administrators can send engagement invites.");
      }
      const ticket = tickets.find((item) => item.id === ticketId);
      if (!ticket) throw new Error("Ticket not found.");
      const idResponse = await apiRequest<ApiEnvelope<{ tickets: ApiTicket[] }>>(
        `/tickets?q=${encodeURIComponent(ticket.id)}&page=1&pageSize=1`,
      );
      const persistedTicket = idResponse.data.tickets[0];
      if (!persistedTicket) throw new Error("The project ticket could not be found.");
      await apiRequest(`/tickets/${persistedTicket.id}/engagements`, {
        method: "POST",
        body: JSON.stringify({ engineerProfileId }),
      });
    }
  };

  const visibleTabs = TABS.map((tab, index) => ({ ...tab, index })).filter(
    ({ index }) =>
      !sessionUser ||
      index !== 2 ||
      sessionUser.role === "ADMIN",
  );

  return (
    <div className="min-h-screen">
      <div
        className="border-b border-blue-100 bg-blue-50 px-4 py-2 text-blue-900"
        aria-label="Security and service commitments"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-7 gap-y-1 text-[11px] font-semibold sm:justify-end sm:text-xs">
          {[
            "ISO 27001 certified",
            "SOC 2 Type II",
            "Mutual NDA",
            "Milestone-protected escrow",
          ].map((point) => (
            <span key={point} className="flex items-center gap-1.5">
              <ShieldCheck size={13} className="shrink-0 text-blue-600" />
              {point}
            </span>
          ))}
        </div>
      </div>

      <header className="border-b border-blue-100 bg-blue-100 text-blue-950">
        <div className="mx-auto max-w-6xl px-4 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-3" aria-label="Aaryacloud home">
              <div className="grid size-10 place-items-center rounded-xl bg-blue-600 text-lg font-black">
                A
              </div>
              <div>
                <div className="text-lg font-bold leading-tight">
                  Aaryacloud{" "}
                  <span className="font-normal text-blue-700">Pvt Ltd</span>
                </div>
                <div className="text-xs text-blue-800/75">
                  AI-Powered Global IT Solutions &amp; On-Demand Talent
                </div>
              </div>
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>ISO 27001</Badge>
              <Badge>SOC 2 Type II</Badge>
              {nda && (
                <Badge tone="blue">
                  <Check size={12} /> NDA Active
                </Badge>
              )}
              {sessionUser ? (
                <Link
                  href="/profile"
                  className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-900 transition hover:bg-blue-50"
                >
                  {sessionUser.name}
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-900 transition hover:bg-blue-50"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                  >
                    <span className="sm:hidden">Join</span>
                    <span className="hidden sm:inline">Create account</span>
                  </Link>
                </>
              )}
            </div>
          </div>
          <nav
            className="mt-4 grid grid-cols-3 gap-1 border-t border-blue-200 pt-3"
            aria-label="Main navigation"
          >
            {visibleTabs.map(({ label, mobileLabel, accessibleLabel, icon: Icon, index }) => (
              <button
                key={label}
                type="button"
                aria-current={activeTab === index ? "page" : undefined}
                aria-label={accessibleLabel}
                onClick={() => setActiveTab(index)}
                className={`flex min-w-0 items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400 sm:text-sm ${
                  activeTab === index
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-blue-900 hover:bg-blue-50 hover:text-blue-950"
                }`}
              >
                <Icon size={15} className="shrink-0" />
                <span className="whitespace-nowrap sm:hidden">{mobileLabel}</span>
                <span className="hidden whitespace-nowrap sm:inline">{label}</span>
                {index === 2 && (
                  <span className="rounded-full bg-blue-600 px-1.5 text-[10px] text-white">
                    {tickets.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <section className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="max-w-3xl">
            <p className="text-[11px] font-bold tracking-[0.16em] text-blue-700">
              {PAGE_INTRO[activeTab].eyebrow}
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0a192f] sm:text-3xl">
              {PAGE_INTRO[activeTab].title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              {PAGE_INTRO[activeTab].description}
            </p>
          </div>
          <div className="pb-0.5">
            {sessionUser ? (
              <Badge tone="blue">
                <ShieldCheck size={13} /> Secure workspace
              </Badge>
            ) : (
              <Badge tone="slate">
                <ShieldCheck size={13} /> Demo workspace
              </Badge>
            )}
          </div>
        </section>

        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          {TRUST_POINTS.map(({ icon: Icon, title, detail }) => (
            <div
              key={title}
              className="flex gap-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm"
            >
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                <Icon size={19} />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#0a192f]">{title}</div>
                <div className="mt-0.5 text-xs leading-5 text-slate-500">{detail}</div>
              </div>
            </div>
          ))}
        </div>

        {sessionUser && backendNotice && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {backendNotice}
          </div>
        )}

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
        >
          {activeTab === 0 && (
            <ClientWorkspace
              nda={nda}
              onOpenNda={() => setNdaOpen(true)}
              onCreateTicket={addTicket}
              onOpenCommandCenter={() => setActiveTab(2)}
            />
          )}
          {activeTab === 1 && <TalentHub onRegister={addEngineer} />}
          {activeTab === 2 && (
            <CommandCenter
              tickets={tickets}
              engineers={engineers}
              onSendInvite={sendInvite}
            />
          )}
        </motion.div>
      </main>

      <footer className="px-4 pb-8 text-center text-xs text-slate-400">
        Aaryacloud Pvt Ltd · AI-assisted IT solutions, vetted talent and
        milestone escrow
      </footer>

      <NdaDialog
        open={ndaOpen}
        onOpenChange={setNdaOpen}
        onSign={signNda}
      />
    </div>
  );
}
