"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Card, Button } from "@/components/ui/primitives";
import { apiRequest } from "@/lib/api-client";
import { services } from "@/lib/services";

type Entry = {
  id: string;
  kind: "BLOG" | "FAQ";
  slug: string;
  title: string;
  body: string;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string | null;
  authorName: string | null;
  authorBio: string | null;
  category: string | null;
  tags: string[];
  featuredImageUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  serviceSlug: string | null;
  aiApproved: boolean;
  version: number;
};

type ContentReport = { data: { entries: Entry[]; total: number; pageSize: number } };
type AuditReport = { data: { entries: { id: string; actorId: string; action: string; entityId: string; createdAt: string }[]; total: number; pageSize: number } };

function localDateTime(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function AdminContent() {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [revision, setRevision] = useState(0);
  const queryClient = useQueryClient();
  const report = useQuery({
    queryKey: ["admin-content", page],
    queryFn: () => apiRequest<ContentReport>(`/admin/content?page=${page}&pageSize=20`),
    retry: false,
    gcTime: 0,
  });
  const save = useMutation({
    mutationFn: ({ id, version, data }: { id?: string; version?: number; data: Record<string, unknown> }) =>
      apiRequest(id ? `/admin/content/${id}` : "/admin/content", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(id ? { version, data } : data),
      }),
    onSuccess: async () => {
      setEditing(null);
      setRevision((value) => value + 1);
      await queryClient.invalidateQueries({ queryKey: ["admin-content"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-audit"] });
    },
  });
  const approve = useMutation({
    mutationFn: ({ id, approved, version }: { id: string; approved: boolean; version: number }) =>
      apiRequest(`/admin/content/${id}/ai-approval`, { method: "POST", body: JSON.stringify({ approved, version }) }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-content"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-audit"] });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) || "").trim();
    const optional = (name: string) => text(name) || null;
    const date = text("publishedAt");
    const data = {
      kind: text("kind"), slug: text("slug"), title: text("title"), body: text("body"),
      status: text("status"), publishedAt: date ? new Date(date).toISOString() : null,
      authorName: optional("authorName"), authorBio: optional("authorBio"),
      category: optional("category"), tags: text("tags").split(",").map((tag) => tag.trim()).filter(Boolean),
      featuredImageUrl: optional("featuredImageUrl"), seoTitle: optional("seoTitle"),
      seoDescription: optional("seoDescription"), serviceSlug: optional("serviceSlug"),
    };
    save.mutate({ id: editing?.id, version: editing?.version, data });
  }

  const inputClass = "mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-slate-900";
  const labelClass = "block text-sm font-medium text-slate-700";

  return (
    <>
      <Card className="mt-5">
        <h2 className="text-lg font-bold text-blue-950">Blog and FAQ management</h2>
        <p className="mt-2 text-sm text-slate-600">Content is published only on or after its publication date. Editing removes AI approval until an administrator reviews it again.</p>
        <form key={`${editing?.id || "new"}-${revision}`} onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-2">
          <label className={labelClass}>Content type<select name="kind" defaultValue={editing?.kind || "BLOG"} className={inputClass}><option value="BLOG">Blog article</option><option value="FAQ">FAQ</option></select></label>
          <label className={labelClass}>Status<select name="status" defaultValue={editing?.status || "DRAFT"} className={inputClass}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published or scheduled</option></select></label>
          <label className={labelClass}>Title<input name="title" defaultValue={editing?.title || ""} required minLength={3} maxLength={200} className={inputClass} /></label>
          <label className={labelClass}>URL slug<input name="slug" defaultValue={editing?.slug || ""} required maxLength={160} pattern="[a-z0-9]+(-[a-z0-9]+)*" className={inputClass} /></label>
          <label className={`${labelClass} md:col-span-2`}>Article or answer<textarea name="body" defaultValue={editing?.body || ""} required minLength={10} maxLength={30000} rows={8} className={inputClass} /></label>
          <label className={labelClass}>Publication date and time (your local time)<input name="publishedAt" type="datetime-local" defaultValue={localDateTime(editing?.publishedAt)} className={inputClass} /></label>
          <label className={labelClass}>Category<input name="category" defaultValue={editing?.category || ""} maxLength={100} className={inputClass} /></label>
          <label className={labelClass}>Author name<input name="authorName" defaultValue={editing?.authorName || ""} maxLength={160} className={inputClass} /></label>
          <label className={labelClass}>Author biography<input name="authorBio" defaultValue={editing?.authorBio || ""} maxLength={1000} className={inputClass} /></label>
          <label className={labelClass}>Tags (comma separated)<input name="tags" defaultValue={editing?.tags.join(", ") || ""} className={inputClass} /></label>
          <label className={labelClass}>Featured image URL (HTTPS)<input name="featuredImageUrl" type="url" defaultValue={editing?.featuredImageUrl || ""} maxLength={1000} className={inputClass} /></label>
          <label className={labelClass}>SEO title<input name="seoTitle" defaultValue={editing?.seoTitle || ""} maxLength={200} className={inputClass} /></label>
          <label className={labelClass}>SEO description<input name="seoDescription" defaultValue={editing?.seoDescription || ""} maxLength={320} className={inputClass} /></label>
          <label className={labelClass}>Related service<select name="serviceSlug" defaultValue={editing?.serviceSlug || ""} className={inputClass}><option value="">None</option>{services.map((service) => <option key={service.slug} value={service.slug}>{service.title}</option>)}</select></label>
          <div className="flex flex-wrap items-end gap-3">
            <Button type="submit" disabled={save.isPending}>{editing ? "Save changes" : "Create content"}</Button>
            {editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); setRevision((value) => value + 1); }}>Cancel editing</Button>}
          </div>
          {save.error && <p role="alert" className="text-sm text-red-700 md:col-span-2">{save.error.message}</p>}
          {save.isSuccess && <p role="status" className="text-sm text-green-700 md:col-span-2">Content saved.</p>}
        </form>

        <h3 className="mt-8 font-bold text-blue-950">Content for review</h3>
        {report.isPending && <p className="mt-3 text-sm text-slate-600">Loading content...</p>}
        {report.error && <p role="alert" className="mt-3 text-sm text-red-700">{report.error.message}</p>}
        {approve.error && <p role="alert" className="mt-3 text-sm text-red-700">{approve.error.message}</p>}
        {report.data && (
          <>
            {report.data.data.entries.length === 0 ? <p className="mt-3 text-sm text-slate-500">No content has been created.</p> : (
              <ul className="mt-3 divide-y divide-slate-100">
                {report.data.data.entries.map((entry) => (
                  <li key={entry.id} className="py-4">
                    <p className="font-semibold text-blue-950">{entry.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{entry.kind} · {entry.status} · AI {entry.aiApproved ? "approved" : "not approved"}</p>
                    <details className="mt-2 text-sm"><summary className="cursor-pointer text-blue-700">Review content</summary><p className="mt-2 whitespace-pre-wrap break-words text-slate-700">{entry.body}</p></details>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button type="button" variant="outline" onClick={() => { setEditing(entry); setRevision((value) => value + 1); }}>Edit</Button>
                      <Button type="button" variant="outline" disabled={approve.isPending} onClick={() => approve.mutate({ id: entry.id, approved: !entry.aiApproved, version: entry.version })}>{entry.aiApproved ? "Revoke AI approval" : "Approve for AI"}</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex items-center gap-3 text-sm">
              <Button type="button" variant="outline" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
              <span>Page {page} · {report.data.data.total} items</span>
              <Button type="button" variant="outline" disabled={page * report.data.data.pageSize >= report.data.data.total} onClick={() => setPage((value) => value + 1)}>Next</Button>
            </div>
          </>
        )}
      </Card>
      <AuditLog />
    </>
  );
}

function AuditLog() {
  const [page, setPage] = useState(1);
  const report = useQuery({
    queryKey: ["admin-audit", page],
    queryFn: () => apiRequest<AuditReport>(`/admin/audit?page=${page}&pageSize=20`),
    retry: false,
    gcTime: 0,
  });
  return (
    <Card className="mt-5">
      <h2 className="text-lg font-bold text-blue-950">Administrative audit log</h2>
      {report.isPending && <p className="mt-3 text-sm text-slate-600">Loading audit log...</p>}
      {report.error && <p role="alert" className="mt-3 text-sm text-red-700">{report.error.message}</p>}
      {report.data && (
        <>
          {report.data.data.entries.length === 0 ? <p className="mt-3 text-sm text-slate-500">No recorded changes.</p> : (
            <ul className="mt-3 divide-y divide-slate-100">{report.data.data.entries.map((item) => <li key={item.id} className="break-all py-2 text-xs text-slate-600">{new Date(item.createdAt).toISOString()} · {item.action} · actor {item.actorId} · item {item.entityId}</li>)}</ul>
          )}
          <div className="mt-4 flex items-center gap-3 text-sm">
            <Button type="button" variant="outline" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span>Page {page} · {report.data.data.total} entries</span>
            <Button type="button" variant="outline" disabled={page * report.data.data.pageSize >= report.data.data.total} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </>
      )}
    </Card>
  );
}
