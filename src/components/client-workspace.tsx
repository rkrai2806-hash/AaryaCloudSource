"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  LockKeyhole,
  LoaderCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { generateBlueprint, type Blueprint } from "@/actions/blueprint";
import {
  DOMAINS,
  INDUSTRIES,
  type Ticket,
} from "@/lib/portal-data";
import type { NdaSignature } from "@/components/nda-dialog";
import { Badge, Button, Card } from "@/components/ui/primitives";

const requestSchema = z.object({
  industry: z.enum(INDUSTRIES),
  domain: z.enum(DOMAINS),
  description: z.string().trim().min(10, "Describe your requirement in at least 10 characters.").max(4000),
});

type RequestValues = z.infer<typeof requestSchema>;
export type TicketSubmission = {
  description: string;
  budgetCents: number;
  estimateWeeks: number;
};

const STEPS = [
  "Parsing requirement…",
  "Mapping compliance frameworks…",
  "Estimating effort & risk…",
  "Building escrow milestones…",
];

function SectionTitle({
  number,
  children,
}: {
  number: string;
  children: React.ReactNode;
}) {
  return (
    <h2 className="flex items-center gap-2.5 font-bold text-[#0a192f]">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-600 text-xs text-white">
        {number}
      </span>
      {children}
    </h2>
  );
}

function LabeledSelect({
  label,
  options,
  ...props
}: {
  label: string;
  options: readonly string[];
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="block text-sm font-medium text-slate-600">
      {label}
      <select {...props} className="form-input mt-1.5">
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function BlueprintView({
  blueprint,
  onSubmit,
  submitted,
  submitting,
  onOpenCommandCenter,
}: {
  blueprint: Blueprint;
  onSubmit: () => void;
  submitted: boolean;
  submitting: boolean;
  onOpenCommandCenter: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-blue-700 p-4 text-white">
          <div className="text-xs text-white/65">Estimated Cost</div>
          <div className="mt-1 text-2xl font-bold">
            ${blueprint.cost.toLocaleString("en-US")}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs text-slate-500">Timeline</div>
          <div className="mt-1 text-2xl font-bold text-[#0a192f]">
            {blueprint.weeks} wks
          </div>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
          <div className="text-xs text-blue-700">Payment Protection</div>
          <div className="mt-1 text-lg font-bold text-blue-700">
            100% Escrow
          </div>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-bold text-[#0a192f]">
            Technical Scope
          </h3>
          <ol className="space-y-2 text-sm text-slate-700">
            {blueprint.scope.map((item, index) => (
              <li key={item} className="flex gap-2">
                <span className="font-bold text-blue-600">{index + 1}.</span>
                {item}
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h3 className="mb-2 text-sm font-bold text-[#0a192f]">
            Compliance Checklist
          </h3>
          <ul className="space-y-2 text-sm text-slate-700">
            {blueprint.compliance.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <ShieldCheck
                  size={16}
                  className="mt-0.5 shrink-0 text-blue-600"
                />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div>
        <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#0a192f]">
          <Wallet size={16} className="text-blue-600" />
          Escrow Milestone Breakdown
        </h3>
        <div
          className="mb-3 flex h-3 overflow-hidden rounded-full"
          aria-label="Escrow milestone split: 30%, 40%, 30%"
        >
          {blueprint.milestones.map((milestone, index) => (
            <div
              key={milestone.name}
              className={["bg-blue-300", "bg-blue-500", "bg-blue-700"][index]}
              style={{ width: `${milestone.percentage}%` }}
            />
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {blueprint.milestones.map((milestone) => (
            <div
              key={milestone.name}
              className="rounded-lg border border-slate-200 p-3 text-sm"
            >
              <div className="font-semibold text-[#0a192f]">
                {milestone.percentage}% · $
                {milestone.amount.toLocaleString("en-US")}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                {milestone.name}
              </div>
              <div className="mt-1.5 text-xs text-blue-700">
                Released on your approval
              </div>
            </div>
          ))}
        </div>
      </div>

      {submitted ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={17} />
            Ticket added to the Command Center queue.
          </span>
          <button
            type="button"
            onClick={onOpenCommandCenter}
            className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
          >
            Open Command Center <ArrowRight size={14} />
          </button>
        </div>
      ) : (
        <Button
          type="button"
          variant="success"
          className="w-full py-3"
          onClick={onSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <Send size={17} />
          )}
          {submitting ? "Submitting…" : "Submit to Aaryacloud Team"}
        </Button>
      )}
    </div>
  );
}

export function ClientWorkspace({
  nda,
  onOpenNda,
  onCreateTicket,
  onOpenCommandCenter,
}: {
  nda: NdaSignature | null;
  onOpenNda: () => void;
  onCreateTicket: (
    ticket: Ticket,
    details: TicketSubmission,
  ) => Promise<void>;
  onOpenCommandCenter: () => void;
}) {
  const [progressStep, setProgressStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
    reset,
  } = useForm<RequestValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      industry: INDUSTRIES[0],
      domain: DOMAINS[0],
      description: "",
    },
  });
  const mutation = useMutation({
    mutationFn: generateBlueprint,
    onSuccess: () => setSubmitted(false),
  });

  useEffect(() => {
    if (!mutation.isPending) {
      setProgressStep(0);
      return;
    }
    const timer = window.setInterval(() => {
      setProgressStep((step) => (step + 1) % STEPS.length);
    }, 650);
    return () => window.clearInterval(timer);
  }, [mutation.isPending]);

  const submitRequest = (values: RequestValues) => {
    setSubmitted(false);
    mutation.mutate(values);
  };

  const submitTicket = async () => {
    const blueprint = mutation.data;
    if (!blueprint) return;
    const { industry, domain } = getValues();
    setSubmitError(null);
    setSubmitting(true);
    try {
      await onCreateTicket(
        {
          id: `AC-${1042 + Math.floor(Math.random() * 900)}`,
          title: `${domain} – ${industry.split(" /")[0]}`,
          location: "Client Portal (New)",
          industry,
          domain,
          budget: `$${blueprint.cost.toLocaleString("en-US")}`,
          age: "just now",
          fresh: true,
        },
        {
          description: getValues("description"),
          budgetCents: blueprint.cost * 100,
          estimateWeeks: blueprint.weeks,
        },
      );
      setSubmitted(true);
      reset({ ...getValues(), description: "" });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "The request could not be submitted.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const blueprint = mutation.data;

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-2">
        <Card>
          <div className="flex items-center justify-between gap-2">
            <SectionTitle number="1">Automated NDA</SectionTitle>
            {nda ? (
              <Badge>
                <Check size={12} /> Signed
              </Badge>
            ) : (
              <Badge tone="amber">Required</Badge>
            )}
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Sign a mutual NDA instantly before sharing any sensitive
            requirement.
          </p>
          <Button
            type="button"
            variant={nda ? "outline" : "secondary"}
            className={`mt-3 w-full ${nda ? "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100" : ""}`}
            onClick={onOpenNda}
          >
            {nda ? (
              <>
                <LockKeyhole size={16} /> NDA Active · View Certificate
              </>
            ) : (
              "Generate Instant Mutual NDA"
            )}
          </Button>
          {nda && (
            <p className="mt-2 text-xs text-slate-500">
              Signed by {nda.name} · {nda.organization}
            </p>
          )}
        </Card>

        <Card className={!nda ? "relative opacity-65" : ""}>
          <div className="mb-4">
            <SectionTitle number="2">AI Requirement Scoper</SectionTitle>
          </div>
          <form
            onSubmit={handleSubmit(submitRequest)}
            className="space-y-3"
            aria-describedby={!nda ? "nda-required" : undefined}
          >
            <LabeledSelect
              label="Industry"
              options={INDUSTRIES}
              disabled={!nda || mutation.isPending}
              {...register("industry")}
            />
            <LabeledSelect
              label="Domain"
              options={DOMAINS}
              disabled={!nda || mutation.isPending}
              {...register("domain")}
            />
            <label className="block text-sm font-medium text-slate-600">
              Describe your need in plain English
              <textarea
                rows={4}
                {...register("description")}
                disabled={!nda || mutation.isPending}
                placeholder="e.g. We need to secure 400 endpoints and integrate our billing with a new ERP…"
                className="form-input mt-1.5 resize-y"
              />
              {errors.description && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.description.message}
                </span>
              )}
            </label>
            <Button
              type="submit"
              disabled={!nda || mutation.isPending}
              className="w-full"
            >
              {mutation.isPending ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Sparkles size={17} />
              )}
              Analyze with Aaryacloud AI
            </Button>
          </form>
          {!nda && (
            <p id="nda-required" className="mt-2 text-xs text-amber-700">
              Sign the NDA to unlock the requirement scoper.
            </p>
          )}
        </Card>
      </div>

      <Card className="min-h-[420px] lg:col-span-3">
        <div className="mb-4">
          <SectionTitle number="3">AI Blueprint &amp; Escrow Quote</SectionTitle>
        </div>
        {mutation.error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {mutation.error.message}
          </div>
        )}
        {submitError && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {submitError}
          </div>
        )}
        <AnimatePresence mode="wait">
          {mutation.isPending ? (
            <motion.div
              key="progress"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mx-auto max-w-sm space-y-3 py-12"
              aria-live="polite"
            >
              {STEPS.map((step, index) => (
                <div
                  key={step}
                  className={`flex items-center gap-2 text-sm ${index <= progressStep ? "text-[#0a192f]" : "text-slate-300"}`}
                >
                  {index < progressStep ? (
                    <Check size={16} className="text-blue-500" />
                  ) : index === progressStep ? (
                    <LoaderCircle
                      size={16}
                      className="animate-spin text-blue-600"
                    />
                  ) : (
                    <span className="size-4" />
                  )}
                  {step}
                </div>
              ))}
            </motion.div>
          ) : blueprint ? (
            <motion.div
              key="blueprint"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <BlueprintView
                blueprint={blueprint}
                onSubmit={() => void submitTicket()}
                submitted={submitted}
                submitting={submitting}
                onOpenCommandCenter={onOpenCommandCenter}
              />
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid min-h-[300px] place-content-center px-4 text-center text-slate-400"
            >
              <FileText size={40} className="mx-auto mb-3" strokeWidth={1.5} />
              <p className="max-w-sm text-sm">
                Your technical scope, compliance checklist and escrow plan will
                appear here.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </div>
  );
}
