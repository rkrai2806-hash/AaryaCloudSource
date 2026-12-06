"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  LockKeyhole,
  LoaderCircle,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { INDUSTRIES, type Engineer, type Mastery, type Ticket } from "@/lib/portal-data";
import { Badge, Button, Card } from "@/components/ui/primitives";

type Match = Engineer & { score: number };

const DOMAIN_MASTERY: Record<Ticket["domain"], Mastery> = {
  "Custom Software": "Full-Stack",
  "Mobile App": "Full-Stack",
  ERP: "ERP",
  "Data Center / Networking": "Cisco / Networking",
  Hardware: "Hardware",
  "Cybersecurity / VAPT Audit": "Cybersecurity",
};

export function CommandCenter({
  tickets,
  engineers,
  onSendInvite,
}: {
  tickets: Ticket[];
  engineers: Engineer[];
  onSendInvite: (ticketReference: string, engineerProfileId: string) => Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState(tickets[0]?.id ?? "");
  const [matches, setMatches] = useState<Record<string, Match[]>>({});
  const [matchingId, setMatchingId] = useState<string | null>(null);
  const [invited, setInvited] = useState<Record<string, boolean>>({});
  const [sendingInvite, setSendingInvite] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [industryFilter, setIndustryFilter] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);
  const pageSize = 5;
  const selected = tickets.find((ticket) => ticket.id === selectedId) ?? tickets[0];
  const currentMatches = selected ? matches[selected.id] : undefined;
  const filteredTickets = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = tickets
      .filter((ticket) => {
        const matchesSearch =
          !needle ||
          [ticket.id, ticket.title, ticket.location, ticket.domain]
            .join(" ")
            .toLowerCase()
            .includes(needle);
        return matchesSearch && (!industryFilter || ticket.industry === industryFilter);
      });
    return sortOrder === "newest" ? filtered : filtered.reverse();
  }, [industryFilter, search, sortOrder, tickets]);
  const pageCount = Math.max(1, Math.ceil(filteredTickets.length / pageSize));
  const visibleTickets = filteredTickets.slice((page - 1) * pageSize, page * pageSize);

  const autoMatch = () => {
    if (!selected) return;
    setMatchingId(selected.id);
    window.setTimeout(() => {
      const desiredMastery = DOMAIN_MASTERY[selected.domain];
      const ranked = engineers
        .map((engineer) => ({
          ...engineer,
          score: Math.min(
            99,
            (engineer.mastery === desiredMastery ? 78 : 40) +
              Math.min(engineer.experience, 12) +
              (engineer.workMode === "Full-Time" ? 3 : 0) +
              (engineer.name.charCodeAt(0) % 4),
          ),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);
      setMatches((current) => ({ ...current, [selected.id]: ranked }));
      setMatchingId(null);
    }, 900);
  };

  const sendInvite = async () => {
    if (!selected || !currentMatches?.[0]) return;
    setInviteError(null);
    setSendingInvite(true);
    try {
      await onSendInvite(selected.id, currentMatches[0].id);
      setInvited((current) => ({ ...current, [selected.id]: true }));
    } catch (error) {
      setInviteError(
        error instanceof Error ? error.message : "The invitation could not be sent.",
      );
    } finally {
      setSendingInvite(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="space-y-3 lg:col-span-2">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-[#0a192f]">Live Ticket Queue</h2>
          <Badge tone="blue">{filteredTickets.length} open</Badge>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
          <label className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search tickets…"
              aria-label="Search tickets"
              className="form-input pl-9"
            />
          </label>
          <select
            aria-label="Filter tickets by industry"
            value={industryFilter}
            onChange={(event) => {
              setIndustryFilter(event.target.value);
              setPage(1);
            }}
            className="form-input"
          >
            <option value="">All industries</option>
            {INDUSTRIES.map((industry) => (
              <option key={industry} value={industry}>
                {industry}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort tickets"
            value={sortOrder}
            onChange={(event) =>
              setSortOrder(event.target.value === "oldest" ? "oldest" : "newest")
            }
            className="form-input sm:col-span-2 lg:col-span-1"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
        {filteredTickets.length === 0 ? (
          <Card className="text-center text-sm text-slate-500">
            No tickets match those filters.
          </Card>
        ) : (
          visibleTickets.map((ticket) => (
            <button
              key={ticket.id}
              type="button"
              onClick={() => setSelectedId(ticket.id)}
              className={`w-full rounded-xl border bg-white p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                selected?.id === ticket.id
                  ? "border-blue-600 ring-2 ring-blue-100"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <span className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  {ticket.id} · {ticket.age}
                </span>
                {ticket.fresh && <Badge tone="blue">NEW</Badge>}
              </span>
              <span className="mt-1 block text-sm font-semibold text-[#0a192f]">
                {ticket.title}
              </span>
              <span className="mt-1 block text-xs text-slate-500">
                {ticket.location} · {ticket.budget}
              </span>
            </button>
          ))
        )}
        {filteredTickets.length > pageSize && (
          <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs text-slate-500">
            <span>
              Page {page} of {pageCount}
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                aria-label="Previous ticket page"
                disabled={page === 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="rounded p-1 hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                aria-label="Next ticket page"
                disabled={page === pageCount}
                onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                className="rounded p-1 hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </div>

      {selected ? (
        <Card className="lg:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500">{selected.id}</div>
              <h2 className="mt-0.5 text-lg font-bold text-[#0a192f]">
                {selected.title}
              </h2>
              <p className="text-sm text-slate-600">
                {selected.location} · {selected.industry} · {selected.domain}
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">Quoted</div>
              <div className="text-xl font-bold text-[#0a192f]">
                {selected.budget}
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge>
              <LockKeyhole size={12} /> NDA: Signed
            </Badge>
            <Badge>
              <CircleDollarSign size={12} /> Escrow: Ready
            </Badge>
            <Badge>
              <ShieldCheck size={12} /> ISO/SOC2 Workspace
            </Badge>
          </div>
          <Button
            type="button"
            className="mt-5 w-full"
            disabled={matchingId === selected.id || engineers.length === 0}
            onClick={autoMatch}
          >
            {matchingId === selected.id ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Sparkles size={17} />
            )}
            AI Auto-Match Engineer
          </Button>
          {engineers.length === 0 && (
            <p className="mt-2 text-xs text-slate-500">
              Register a talent profile before matching this project.
            </p>
          )}

          <AnimatePresence>
            {currentMatches && (
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 space-y-2"
              >
                <h3 className="text-sm font-bold text-[#0a192f]">
                  Top vetted matches
                </h3>
                {currentMatches.map((engineer, index) => (
                  <div
                    key={engineer.id}
                    className="flex items-center gap-3 rounded-lg border border-slate-200 p-3"
                  >
                    <div className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-600 text-sm font-bold text-white">
                      {engineer.name[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[#0a192f]">
                        {engineer.name}
                        {index === 0 && (
                          <Badge>
                            <BadgeCheck size={12} /> Best fit
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {engineer.mastery} · {engineer.experience} yrs ·{" "}
                        {engineer.workMode}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-emerald-600">
                        {engineer.score}%
                      </div>
                      <div className="text-[10px] text-slate-400">match</div>
                    </div>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  disabled={invited[selected.id] || sendingInvite}
                  className={`w-full ${invited[selected.id] ? "border-emerald-300 text-emerald-700" : ""}`}
                  onClick={() => void sendInvite()}
                >
                  {sendingInvite ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : invited[selected.id] ? (
                    <Check size={16} />
                  ) : (
                    <Send size={16} />
                  )}
                  {invited[selected.id]
                    ? "Invitation sent · NDA & escrow terms attached"
                    : sendingInvite
                      ? "Sending invitation…"
                      : "Send Engagement Invite"}
                </Button>
                {inviteError && (
                  <p role="alert" className="text-sm text-red-700">
                    {inviteError}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      ) : (
        <Card className="grid min-h-64 place-content-center text-center text-sm text-slate-500 lg:col-span-3">
          No tickets to display yet.
        </Card>
      )}
    </div>
  );
}
