import Image from "next/image";

export function Footer() {
  return (
    <footer className="bg-deep text-white/90">
      <div className="shell flex flex-col gap-8 py-12 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-heading text-2xl text-white">Guruji Sangat Portland</p>
          <p lang="hi" className="mt-3">
            ॐ नमः शिवाय · शिव जी सदा सहाय
            <br />
            ॐ नमः शिवाय · गुरु जी सदा सहाय
          </p>
          <p className="mt-4 text-sm">
            A community of devotees in Portland, Oregon. For the original teachings, visit{" "}
            <a href="https://www.gurujimaharaj.com/" className="underline underline-offset-4">
              GurujiMaharaj.com
            </a>
            .
          </p>
        </div>
        <div className="w-fit shrink-0 rounded-lg bg-[#f6e9d7] p-2">
          <Image
            src="/images/signature.png"
            alt="Blessings Always, Guruji"
            width={150}
            height={128}
            className="mix-blend-multiply"
          />
        </div>
      </div>
    </footer>
  );
}
