import Image from "next/image";

export function BrandLogo() {
  return (
    <Image
      src="/aaryacloud-logo.webp"
      alt=""
      width={299}
      height={79}
      priority
      className="h-auto w-[140px] mix-blend-multiply"
    />
  );
}
