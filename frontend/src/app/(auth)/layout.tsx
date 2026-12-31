import Image from "next/image";
import Link from "next/link";

import { Logo } from "@/components/site/logo";
import { ThemeToggle } from "@/components/site/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <div className="flex flex-col px-5 py-5 sm:px-8">
        <div className="flex items-center justify-between">
          <Link href="/">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
        <main id="content" className="mx-auto my-auto w-full max-w-md py-12">
          {children}
        </main>
      </div>
      <div className="relative hidden lg:block">
        <Image
          src="/images/shivling-sunset.webp"
          alt="A Shivling and trident against the setting sun"
          fill
          loading="eager"
          className="object-cover object-[64%_50%]"
        />
      </div>
    </div>
  );
}
