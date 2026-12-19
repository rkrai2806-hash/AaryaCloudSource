"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BadgeCheck,
  BriefcaseBusiness,
  ClipboardList,
  LoaderCircle,
  RefreshCw,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { AuthBrand } from "@/components/auth-brand";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { apiRequest, ApiError } from "@/lib/api-client";

type DashboardReport = {
  data: {
    totals: { clients: number; talent: number; verifiedTalent: number; tickets: number };
    ticketsByStatus: { status: string; count: number }[];
    monthly: { month: string; clients: number; talent: number; tickets: number }[];
    recentTickets: {
      id: string;
      reference: string;
      title: string;
      status: string;
      createdAt: string;
      owner: { name: string };
    }[];
    recentTalent: {
      id: string;
      mastery: string;
      verified: boolean;
      createdAt: string;
      user: { name: string };
    }[];
  };
};

const series = [
  { key: "clients", label: "Clients", color: "bg-blue-600" },
  { key: "talent", label: "Talent", color: "bg-cyan-500" },
  { key: "tickets", label: "Requests", color: "bg-violet-500" },
] as const;

function monthLabel(month: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

function dateLabel(date: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(date));
}

function statusLabel(status: string) {
  return status.toLowerCase().replaceAll("_", " ");
}

export function AdminDashboard() {
  const report = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => apiRequest<DashboardReport>("/admin/dashboard"),
    retry: false,
    gcTime: 0,
  });

  if (report.isPending) {
    return (
      <main className="grid min-h-72 place-items-center" role="status" aria-label="Loading dashboard">
        <LoaderCircle className="animate-spin text-blue-600" size={28} />
      </main>
    );
  }

  if (report.error) {
    const status = report.error instanceof ApiError ? report.error.status : null;
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <Card className="text-center">
          <h1 className="text-lg font-bold text-blue-950">
            {status === 401 ? "Sign in required" : status === 403 ? "Administrator access required" : "Dashboard unavailable"}
          </h1>
          <p role="alert" className="mt-2 text-sm text-slate-600">{report.error.message}</p>
          <Link
            href={status === 401 ? "/login" : "/"}
            className="mt-4 inline-flex text-sm font-semibold text-blue-700 hover:underline"
          >
            {status === 401 ? "Go to sign in" : "Return to the portal"}
          </Link>
        </Card>
      </main>
    );
  }

  const { totals, ticketsByStatus, monthly, recentTickets, recentTalent } = report.data.data;
  const maxMonthly = Math.max(1, ...monthly.flatMap((month) => [month.clients, month.talent, month.tickets]));
  const maxStatus = Math.max(1, ...ticketsByStatus.map((item) => item.count));
  const cards = [
    { label: "Client accounts", value: totals.clients, icon: UsersRound, detail: "Registered clients" },
    { label: "Talent profiles", value: totals.talent, icon: BriefcaseBusiness, detail: "Registered profiles" },
    { label: "Verified talent", value: totals.verifiedTalent, icon: BadgeCheck, detail: "Verified profiles" },
    { label: "Client requests", value: totals.tickets, icon: ClipboardList, detail: "All project requests" },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <AuthBrand />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">Administrator workspace</p>
          <h1 className="mt-1 text-3xl font-bold text-blue-950">Client &amp; talent dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">Live records from the Client Portal and Talent Hub.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline">
            <ArrowLeft size={16} /> Portal
          </Link>
          <Button variant="outline" type="button" onClick={() => void report.refetch()} disabled={report.isFetching}>
            <RefreshCw size={16} className={report.isFetching ? "animate-spin" : ""} /> Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, detail }) => (
          <Card key={label}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-600">{label}</p>
              <Icon size={20} className="text-blue-600" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-bold text-blue-950">{value.toLocaleString()}</p>
            <p className="mt-1 text-xs text-slate-500">{detail}</p>
          </Card>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="text-lg font-bold text-blue-950">New records over time</h2>
          <p className="mt-1 text-sm text-slate-500">Last six calendar months, including the current month (UTC).</p>
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
            {series.map((item) => (
              <span key={item.key} className="flex items-center gap-1.5">
                <span className={`size-2.5 rounded-full ${item.color}`} aria-hidden="true" /> {item.label}
              </span>
            ))}
          </div>
          <div className="mt-5 space-y-4">
            {monthly.map((month) => (
              <div key={month.month} className="grid grid-cols-[68px_1fr] items-center gap-3">
                <span className="text-xs font-semibold text-slate-600">{monthLabel(month.month)}</span>
                <div className="space-y-1">
                  {series.map((item) => (
                    <div key={item.key} className="flex items-center gap-2">
                      <div className="h-2 flex-1 rounded-full bg-slate-100" aria-hidden="true">
                        <div className={`h-full rounded-full ${item.color}`} style={{ width: `${(month[item.key] / maxMonthly) * 100}%` }} />
                      </div>
                      <span className="w-7 text-right text-xs text-slate-600">
                        <span className="sr-only">{item.label}: </span>{month[item.key]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold text-blue-950">Request status</h2>
          <p className="mt-1 text-sm text-slate-500">All client project requests.</p>
          <div className="mt-5 space-y-4">
            {ticketsByStatus.map(({ status, count }) => (
              <div key={status}>
                <div className="mb-1 flex justify-between gap-2 text-sm">
                  <span className="capitalize text-slate-700">{statusLabel(status)}</span>
                  <span className="font-semibold text-blue-950">{count}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100" aria-hidden="true">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${(count / maxStatus) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold text-blue-950">Recent client requests</h2>
          {recentTickets.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No client requests yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {recentTickets.map((ticket) => (
                <li key={ticket.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-blue-950">{ticket.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{ticket.owner.name} · {ticket.reference} · {dateLabel(ticket.createdAt)}</p>
                  </div>
                  <Badge tone="slate"><span className="capitalize">{statusLabel(ticket.status)}</span></Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="text-lg font-bold text-blue-950">Recent talent profiles</h2>
          {recentTalent.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No talent profiles yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {recentTalent.map((profile) => (
                <li key={profile.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-blue-950">{profile.user.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{profile.mastery} · {dateLabel(profile.createdAt)}</p>
                  </div>
                  <Badge tone={profile.verified ? "green" : "amber"}>{profile.verified ? "Verified" : "Unverified"}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </main>
  );
}
