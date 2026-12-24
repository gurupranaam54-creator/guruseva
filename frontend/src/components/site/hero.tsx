import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";

function CloudSky() {
  return (
    <svg
      className="absolute inset-0 -z-30 size-full"
      viewBox="0 0 1440 600"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="1" y2=".6">
          <stop stopColor="#6d537e" />
          <stop offset=".45" stopColor="#bca2c1" />
          <stop offset=".8" stopColor="#efc995" />
          <stop offset="1" stopColor="#ffe9bd" />
        </linearGradient>
        <radialGradient id="light">
          <stop stopColor="#fff0b0" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff0b0" stopOpacity="0" />
        </radialGradient>
        <filter id="cloud" x="-30%" y="-40%" width="160%" height="180%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".008 .021"
            numOctaves="5"
            seed="18"
            result="noise"
          />
          <feColorMatrix
            in="noise"
            type="matrix"
            values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 5 -2.5"
            result="clouds"
          />
          <feComposite in="clouds" in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <rect width="1440" height="600" fill="url(#sky)" />
      <ellipse cx="1210" cy="240" rx="410" ry="290" fill="url(#light)" />
      <rect x="-30" y="30" width="1500" height="560" fill="#fff" filter="url(#cloud)" opacity=".54" />
      <rect y="280" width="1440" height="340" fill="#fff" filter="url(#cloud)" opacity=".32" />
    </svg>
  );
}

export function Hero() {
  return (
    <section className="relative isolate mx-auto mt-4 w-[calc(100%-2rem)] max-w-[1440px] overflow-hidden rounded-3xl sm:mt-6 lg:w-[calc(100%-6rem)]">
      <CloudSky />
      <div className="absolute inset-0 -z-20 bg-linear-to-b from-[#3f2c48]/85 via-[#493552]/45 to-transparent to-75% md:bg-linear-to-r" />
      <div className="shell flex flex-col md:min-h-[36rem] md:justify-center">
        <div className="pt-12 pb-4 text-center md:w-1/2 md:py-12 md:text-left">
          <span className="eyebrow text-[#f8dfaa]">Portland Sangat · Every Monday</span>
          <h1 className="mt-4 text-6xl text-white sm:text-7xl lg:text-8xl">
            Weekly
            <br />
            Satsang
          </h1>
          <p className="mx-auto mt-5 max-w-md text-xl text-white md:mx-0">
            Join us in remembrance of Guruji through shabads, Shiv Puran reading and the sharing of
            satsangs.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/events" />}
              className="bg-gold hover:bg-gold/85 text-[#37283b]"
            >
              Join the next satsang
            </Button>
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              render={<Link href="/register" />}
              className="border-white/80 bg-transparent text-white hover:bg-white/15 hover:text-white"
            >
              Become a member
            </Button>
          </div>
          <p className="mt-5 text-white">Mondays · 5:40 PM Pacific Time · Online via Zoom</p>
        </div>
      </div>
      <Image
        src="/images/shivling.webp"
        alt="The Shivling at Bade Mandir"
        width={639}
        height={425}
        preload
        // Below the words on phones, beside them on wider screens; never behind text.
        className="shivling-mask relative -z-10 mb-10 -ml-[7%] h-auto w-[114%] max-w-none md:absolute md:right-0 md:bottom-16 md:mb-0 md:ml-0 md:w-[58%] md:max-w-[750px]"
      />
      <Image
        src="/images/signature.png"
        alt="Blessings Always, Guruji"
        width={132}
        height={112}
        className="absolute right-4 bottom-3 h-auto w-24 mix-blend-multiply md:right-8 md:bottom-5 md:w-32"
      />
    </section>
  );
}
