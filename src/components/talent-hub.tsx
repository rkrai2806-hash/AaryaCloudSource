"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { BadgeCheck, LockKeyhole, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  MASTERY_OPTIONS,
  WORK_MODES,
  type Engineer,
} from "@/lib/portal-data";
import { Badge, Button, Card } from "@/components/ui/primitives";

const talentSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name."),
  mastery: z.enum(MASTERY_OPTIONS),
  experience: z.number().min(1).max(25),
  workMode: z.enum(WORK_MODES),
  pledge: z.boolean().refine(Boolean, {
    message: "Accept the compliance and NDA pledge to continue.",
  }),
});

type TalentValues = z.infer<typeof talentSchema>;

export function TalentHub({
  onRegister,
  accountName,
}: {
  onRegister: (engineer: Engineer) => Promise<void>;
  accountName: string | null;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<TalentValues>({
    resolver: zodResolver(talentSchema),
    defaultValues: {
      name: "",
      mastery: MASTERY_OPTIONS[0],
      experience: 3,
      workMode: WORK_MODES[0],
      pledge: false,
    },
  });
  useEffect(() => {
    if (accountName) setValue("name", accountName);
  }, [accountName, setValue]);
  const values = watch();

  const submit = async (data: TalentValues) => {
    setSubmitted(false);
    setSubmitError(null);
    try {
      await onRegister({
        id: `eng-${crypto.randomUUID()}`,
        name: data.name,
        mastery: data.mastery,
        experience: data.experience,
        workMode: data.workMode,
      });
      setSubmitted(true);
      reset(data);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "The profile could not be submitted.",
      );
    }
  };

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card>
        <h2 className="text-lg font-bold text-[#0a192f]">
          Register Your Mastery
        </h2>
        <p className="mb-5 mt-1 text-sm text-slate-600">
          Join the vetted talent ecosystem — full-time or flexible hours.
        </p>
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <label className="block text-sm font-medium text-slate-600">
            Full name
            <input
              {...register("name")}
              autoComplete="name"
              placeholder="Your name"
              readOnly={Boolean(accountName)}
              className="form-input mt-1.5"
            />
            {accountName && <span className="mt-1 block text-xs text-slate-500">Your account name is used for your profile.</span>}
            {errors.name && (
              <span className="mt-1 block text-xs text-red-600">
                {errors.name.message}
              </span>
            )}
          </label>

          <label className="block text-sm font-medium text-slate-600">
            Primary Mastery
            <select {...register("mastery")} className="form-input mt-1.5">
              {MASTERY_OPTIONS.map((mastery) => (
                <option key={mastery} value={mastery}>
                  {mastery}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-slate-600">
            Experience:{" "}
            <span className="font-bold text-[#0a192f]">
              {values.experience} years
            </span>
            <input
              {...register("experience", { valueAsNumber: true })}
              type="range"
              min="1"
              max="25"
              className="mt-2 w-full accent-blue-600"
            />
          </label>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-600">
              Work Mode
            </legend>
            <div className="grid gap-2">
              {WORK_MODES.map((mode) => (
                <label
                  key={mode}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    values.workMode === mode
                      ? "border-blue-600 bg-blue-50 font-semibold text-blue-700"
                      : "border-slate-300 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <input
                    {...register("workMode")}
                    type="radio"
                    value={mode}
                    className="accent-blue-600"
                  />
                  {mode}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
            <input
              {...register("pledge")}
              type="checkbox"
              className="mt-1 size-4 shrink-0 accent-blue-600"
            />
            <span>
              <strong>Compliance &amp; NDA Pledge</strong> — I will protect
              client data, sign client NDAs and follow ISO 27001 / SOC 2
              practices. (Required)
              {errors.pledge && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.pledge.message}
                </span>
              )}
            </span>
          </label>
          <Button type="submit" className="w-full">
            Submit for Verification
          </Button>
          {submitError && (
            <p role="alert" className="text-sm text-red-700">
              {submitError}
            </p>
          )}
          {submitted && (
            <p role="status" className="text-sm text-emerald-700">
              {accountName
                ? "Profile submitted for administrator review. It will appear in the talent pool after verification."
                : "Demo profile added in this browser only. Sign in as an IT professional to submit a real profile."}
            </p>
          )}
        </form>
      </Card>

      <div className="space-y-5">
        <motion.div
          layout
          className="rounded-2xl bg-gradient-to-br from-blue-700 to-blue-500 p-6 text-white shadow-sm"
        >
          <div className="mb-4 text-xs uppercase tracking-[0.18em] text-blue-100">
            Profile preview
          </div>
          <div className="flex items-center gap-4">
            <div className="grid size-16 place-items-center rounded-full border-2 border-blue-200 bg-blue-400/20 text-blue-100">
              <BadgeCheck size={32} />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xl font-bold">
                {values.name || "Your Name"}
              </div>
              <div className="text-sm text-slate-300">
                {values.mastery} · {values.experience} yrs · {values.workMode}
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Badge>
              <ShieldCheck size={12} /> Administrator review required
            </Badge>
            {values.pledge && (
              <Badge>
                <LockKeyhole size={12} /> NDA Pledged
              </Badge>
            )}
          </div>
        </motion.div>

        <Card>
          <h3 className="mb-3 font-bold text-[#0a192f]">How it works</h3>
          <ol className="space-y-3 text-sm text-slate-600">
            <li className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">
                1
              </span>
              Submit your profile and preferred work mode.
            </li>
            <li className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">
                2
              </span>
              An administrator reviews the profile before verification.
            </li>
            <li className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">
                3
              </span>
              Verified profiles can be considered for suitable opportunities.
            </li>
          </ol>
        </Card>
      </div>
    </div>
  );
}
