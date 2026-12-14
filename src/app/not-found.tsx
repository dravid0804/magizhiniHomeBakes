import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Cookie } from "lucide-react";
import { BRAND } from "@/config/brand";
import { HeartDivider } from "@/components/ui/Ornaments";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[78vh] max-w-3xl flex-col items-center justify-center px-4 pt-28 pb-16 text-center">
      <div className="stitched-panel w-full p-8 sm:p-12">
        <div className="mx-auto mb-6 relative h-32 w-32 overflow-hidden rounded-full border-4 border-gold-bright bg-cream shadow-2xl">
          <Image
            src={BRAND.logoPath}
            alt={BRAND.name}
            fill
            sizes="128px"
            className="object-cover"
          />
        </div>
        <p className="font-script text-2xl text-gold-bright">Oops! Oven Door Empty</p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-bold text-cream">
          404 — Page Not Found
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm sm:text-base text-oat">
          Looks like this batch hasn&apos;t been baked yet, or the link wandered off the cooling rack. Let&apos;s bring you back to our fresh wholesome treats!
        </p>

        <HeartDivider className="my-6" />

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright px-6 py-3 text-sm font-bold text-ink shadow-lg hover:brightness-110 transition"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back Home</span>
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-gold-bright/50 bg-surface px-6 py-3 text-sm font-semibold text-cream hover:bg-surface-hover transition"
          >
            <Cookie className="h-4 w-4 text-gold-bright" aria-hidden="true" />
            <span>Explore Products</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
