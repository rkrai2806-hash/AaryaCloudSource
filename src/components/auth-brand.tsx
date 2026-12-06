import Link from "next/link";

export function AuthBrand() {
  return (
    <Link
      href="/"
      className="mb-6 inline-flex items-center gap-3"
      aria-label="Aaryacloud home"
    >
      <span className="grid size-10 place-items-center rounded-xl bg-blue-600 text-lg font-black text-white">
        A
      </span>
      <span className="text-left">
        <span className="block text-base font-bold leading-tight text-blue-950">
          Aaryacloud <span className="font-normal text-slate-500">Pvt Ltd</span>
        </span>
        <span className="mt-0.5 block text-xs text-slate-500">
          Secure enterprise IT ecosystem
        </span>
      </span>
    </Link>
  );
}
