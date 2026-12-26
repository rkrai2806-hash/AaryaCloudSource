"use client";

import { motion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  FileText,
  Layers3,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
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
    icon: ShieldCheck,
    title: "Start with confidence",
    detail: "Set up an NDA before sharing your requirements.",
  },
  {
    icon: FileText,
    title: "Define the work",
    detail: "Turn your brief into a structured project plan.",
  },
  {
    icon: UsersRound,
    title: "Connect with talent",
    detail: "Explore a network of technology specialists.",
  },
];

const PAGE_INTRO = [
  {
    eyebrow: "THE AARYACLOUD CLIENT PORTAL",
    title: "Make your next move in technology.",
    description:
      "From an idea to a clear plan. Share your challenge, explore a project scope, and find the expertise to move forward.",
  },
  {
    eyebrow: "THE AARYACLOUD TALENT HUB",
    title: "Your expertise. Meaningful opportunities.",
    description:
      "Build your profile and connect your skills with organizations looking for technology expertise.",
  },
  {
    eyebrow: "THE AARYACLOUD COMMAND CENTER",
    title: "A clearer view of the work ahead.",
    description:
      "Bring project requests and specialist profiles together in one place.",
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
      const { data } = await apiRequest<ApiEnvelope<{ profile: { id: string } }>>("/engineers/me", {
        method: "PUT",
        body: JSON.stringify({
          mastery: engineer.mastery,
          experience: engineer.experience,
          workMode: engineer.workMode,
          ndaPledged: true,
        }),
      });
      setEngineers((current) => current.filter((item) => item.id !== data.profile.id));
      return;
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
      <header className="border-b border-slate-200 bg-white text-slate-900">
        <div className="mx-auto max-w-7xl px-5 pt-4 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 pb-4">
            <Link href="/" className="inline-flex items-center" aria-label="Aaryacloud home">
              <BrandLogo />
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {nda && (
                <Badge tone="blue">
                  <Check size={12} /> NDA Active
                </Badge>
              )}
              {sessionUser?.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="rounded-md px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Admin dashboard
                </Link>
              )}
              {sessionUser ? (
                <Link
                  href="/profile"
                  className="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  {sessionUser.name}
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="rounded-md px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-800"
                  >
                    <span className="sm:hidden">Join</span>
                    <span className="hidden sm:inline">Create account</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                </>
              )}
            </div>
          </div>
          <nav
            className="flex gap-1 overflow-x-auto border-t border-slate-100 pt-1"
            aria-label="Main navigation"
          >
            {visibleTabs.map(({ label, mobileLabel, accessibleLabel, icon: Icon, index }) => (
              <button
                key={label}
                type="button"
                aria-current={activeTab === index ? "page" : undefined}
                aria-label={accessibleLabel}
                onClick={() => setActiveTab(index)}
                className={`flex shrink-0 items-center justify-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400 sm:px-4 sm:text-sm ${
                  activeTab === index
                    ? "border-blue-600 text-blue-700"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon size={15} className="shrink-0" />
                <span className="whitespace-nowrap sm:hidden">{mobileLabel}</span>
                <span className="hidden whitespace-nowrap sm:inline">{label}</span>
                {index === 2 && (
                  <span className="rounded-full bg-slate-100 px-1.5 text-[10px] text-slate-600">
                    {tickets.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <section className="portal-hero overflow-hidden bg-[#101c32] text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-20">
            <div className="relative z-10 max-w-2xl">
              <p className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-cyan-300 sm:text-xs">
                <span className="h-px w-7 bg-cyan-300" aria-hidden="true" />
                {PAGE_INTRO[activeTab].eyebrow}
              </p>
              <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-[1.08] tracking-[-0.035em] sm:text-5xl lg:text-6xl">
                {PAGE_INTRO[activeTab].title}
              </h1>
              <p className="mt-5 max-w-lg text-sm leading-7 text-slate-300 sm:text-base">
                {PAGE_INTRO[activeTab].description}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a href="#workspace" className="inline-flex items-center gap-3 rounded-md bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-cyan-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300">
                  Explore the workspace <ArrowDownRight size={16} aria-hidden="true" />
                </a>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-300">
                  <span className="size-1.5 rounded-full bg-cyan-300" aria-hidden="true" />
                  {sessionUser ? "Account workspace" : "Demo workspace"}
                </span>
              </div>
            </div>
            <div className="portal-hero-panel relative hidden rounded-2xl border border-white/15 bg-white/[0.06] p-6 shadow-2xl backdrop-blur-sm lg:block" aria-hidden="true">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300">Aaryacloud</p>
                  <p className="mt-1 text-lg font-semibold">Ideas to outcomes</p>
                </div>
                <div className="grid size-11 place-items-center rounded-xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-200">
                  <Layers3 size={21} />
                </div>
              </div>
              <div className="space-y-3 pt-5">
                {["Describe your challenge", "Shape the right approach", "Connect with expertise"].map((item, index) => (
                  <div key={item} className="flex items-center gap-4 rounded-lg border border-white/10 bg-[#172a45]/80 px-4 py-3.5">
                    <span className="text-xs font-semibold text-cyan-300">0{index + 1}</span>
                    <span className="text-sm font-medium text-slate-100">{item}</span>
                    <ArrowUpRight size={15} className="ml-auto text-slate-400" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14" id="workspace">
        <div className="mb-8 grid gap-4 border-b border-slate-200 pb-8 sm:grid-cols-3">
          {TRUST_POINTS.map(({ icon: Icon, title, detail }) => (
            <div
              key={title}
              className="flex gap-3"
            >
              <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-blue-100 bg-white text-blue-700">
                <Icon size={18} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                <p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700">Your workspace</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
              {TABS[activeTab].label}
            </h2>
          </div>
          {!sessionUser && <p className="text-xs text-slate-500">Demo activity is not saved. Sign in to use your account.</p>}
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
          {activeTab === 1 && <TalentHub onRegister={addEngineer} accountName={sessionUser?.name ?? null} />}
          {activeTab === 2 && (
            <CommandCenter
              tickets={tickets}
              engineers={engineers}
              onSendInvite={sendInvite}
            />
          )}
        </motion.div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-slate-500 sm:px-8">
          <span className="font-semibold text-slate-800">Aaryacloud Pvt Ltd</span>
          <span>Technology, talent and ideas — brought together.</span>
        </div>
      </footer>

      <NdaDialog
        open={ndaOpen}
        onOpenChange={setNdaOpen}
        onSign={signNda}
      />
    </div>
  );
}
