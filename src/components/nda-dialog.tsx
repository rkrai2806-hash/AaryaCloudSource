"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, LockKeyhole, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/primitives";

const ndaSchema = z.object({
  name: z.string().trim().min(2, "Enter the authorised signatory's full name."),
  organization: z.string().trim().min(2, "Enter your organisation name."),
  accepted: z.boolean().refine(Boolean, {
    message: "Please confirm you are authorised to sign this agreement.",
  }),
});

type NdaValues = z.infer<typeof ndaSchema>;

export type NdaSignature = Pick<NdaValues, "name" | "organization"> & {
  signedAt: string;
};

export function NdaDialog({
  open,
  onOpenChange,
  onSign,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSign: (signature: NdaSignature) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<NdaValues>({
    resolver: zodResolver(ndaSchema),
    defaultValues: { name: "", organization: "", accepted: false },
  });
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submit = async (values: NdaValues) => {
    setSubmitError(null);
    try {
      await onSign({
        name: values.name,
        organization: values.organization,
        signedAt: new Date().toISOString(),
      });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "The agreement could not be signed.",
      );
      return;
    }
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          reset();
          setSubmitError(null);
        }
        onOpenChange(nextOpen);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0a192f]/70 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl focus:outline-none">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                <LockKeyhole size={21} />
              </span>
              <div>
                <Dialog.Title className="text-lg font-bold text-[#0a192f]">
                  Mutual Non-Disclosure Agreement
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-slate-500">
                  Review and sign to securely share your project requirements.
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close
              aria-label="Close agreement"
              className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <X size={20} />
            </Dialog.Close>
          </div>

          <div className="mt-5 h-36 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
            This Mutual NDA is entered between Aaryacloud Pvt Ltd
            (&ldquo;Aaryacloud&rdquo;) and the undersigned organisation
            (&ldquo;Client&rdquo;). Both parties agree to hold all technical,
            commercial and personal information shared in connection with the
            engagement in strict confidence, to use it solely for evaluating
            and delivering the services, and to restrict access to personnel
            with a need to know under equivalent obligations. Obligations
            survive for five (5) years after termination. Data is stored on
            ISO 27001 and SOC 2 Type II audited infrastructure and may be
            disclosed only where required by law. Governing law and
            jurisdiction follow the client&apos;s region as agreed in the
            Master Services Agreement.
          </div>

          <form onSubmit={handleSubmit(submit)} className="mt-4 space-y-3">
            {submitError && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </p>
            )}
            <label className="block text-sm font-medium text-slate-700">
              Authorised signatory full name
              <input
                {...register("name")}
                autoComplete="name"
                className="form-input mt-1.5"
                placeholder="e.g. Alex Morgan"
              />
              {errors.name && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.name.message}
                </span>
              )}
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Organisation name
              <input
                {...register("organization")}
                autoComplete="organization"
                className="form-input mt-1.5"
                placeholder="Your organisation"
              />
              {errors.organization && (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.organization.message}
                </span>
              )}
            </label>
            <label className="flex items-start gap-2 text-sm text-slate-600">
              <input
                {...register("accepted")}
                type="checkbox"
                className="mt-1 size-4 rounded border-slate-300 accent-blue-600"
              />
              <span>
                I am authorised to bind my organisation and accept this NDA
                electronically.
                {errors.accepted && (
                  <span className="mt-1 block text-xs text-red-600">
                    {errors.accepted.message}
                  </span>
                )}
              </span>
            </label>
            <Button
              type="submit"
              variant="success"
              className="w-full"
              disabled={isSubmitting}
            >
              <Check size={17} />
              Sign &amp; Activate Protection
            </Button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
