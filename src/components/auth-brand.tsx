import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export function AuthBrand() {
  return (
    <Link
      href="/"
      className="mb-6 inline-flex flex-col items-start gap-1"
      aria-label="Aaryacloud home"
    >
      <BrandLogo />
      <span className="text-xs text-slate-500">
        Secure enterprise IT ecosystem
      </span>
    </Link>
  );
}
