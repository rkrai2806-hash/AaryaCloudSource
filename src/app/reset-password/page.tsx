import { ResetPasswordForm } from "@/components/password-recovery-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-[#0a192f]">Reset link required</h1>
          <p className="mt-2 text-sm text-slate-600">
            Request a new password reset link to continue.
          </p>
        </div>
      </main>
    );
  }
  return <ResetPasswordForm token={token} />;
}
