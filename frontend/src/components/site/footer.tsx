import Image from "next/image";

import { ExternalLink } from "@/components/site/section";

const COMMONS = "https://commons.wikimedia.org/wiki/File:";
const BY_SA_4 = { name: "CC BY-SA 4.0", href: "https://creativecommons.org/licenses/by-sa/4.0/" };
const BY_SA_3 = { name: "CC BY-SA 3.0", href: "https://creativecommons.org/licenses/by-sa/3.0/" };

// These licences ask for the photographer's name and both links. Keep them together.
const PHOTOS = [
  {
    of: "Portland",
    by: "King of Hearts",
    page: `${COMMONS}Portland_from_Pittock_Mansion_October_2019_panorama_2.jpg`,
    license: BY_SA_4,
  },
  {
    of: "Multnomah Falls",
    by: "King of Hearts",
    page: `${COMMONS}Multnomah_Falls_October_2019_stack.jpg`,
    license: BY_SA_4,
  },
  {
    of: "Japanese Garden",
    by: "King of Hearts",
    page: `${COMMONS}Portland_Japanese_Garden_October_2019_005.jpg`,
    license: BY_SA_4,
  },
  {
    of: "Willamette River",
    by: "Fcb981 and Digon3",
    page: `${COMMONS}Portland_Night_panorama_edit.jpg`,
    license: BY_SA_3,
  },
  {
    of: "Mount Hood",
    by: "Steven Pavlov",
    page: `${COMMONS}Mount_Hood_from_Rocky_Butte_(2017-05-27).jpg`,
    license: BY_SA_4,
  },
  {
    of: "Shivling at sunset",
    by: "MrAashish0x1",
    page: `${COMMONS}Shiva_linga_Shivasambo.jpg`,
    license: BY_SA_4,
  },
];

export function Footer() {
  return (
    <footer className="border-t">
      {/* Room at the end, so the radio in the corner never covers the last line. */}
      <div className="shell pt-12 pb-24">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm">
            <p lang="hi" className="text-base">
              ॐ नमः शिवाय · शिव जी सदा सहाय
              <br />
              ॐ नमः शिवाय · गुरु जी सदा सहाय
            </p>
            <p className="text-muted-foreground mt-4 max-w-md">
              A community of devotees in Portland, Oregon. For the original teachings, visit{" "}
              <ExternalLink href="https://www.gurujimaharaj.com/">GurujiMaharaj.com</ExternalLink>
            </p>
          </div>
          <Image
            src="/images/signature.png"
            alt="Blessings Always, Guruji"
            width={150}
            height={128}
            className="signature shrink-0"
          />
        </div>
        <p className="text-muted-foreground mt-10 text-xs">
          Photographs, cropped:{" "}
          {PHOTOS.map(({ of, by, page, license }, index) => (
            <span key={of}>
              {index > 0 && " · "}
              <a href={page} className="underline underline-offset-2">
                {of}
              </a>{" "}
              by {by} (
              <a href={license.href} className="underline underline-offset-2">
                {license.name}
              </a>
              )
            </span>
          ))}
        </p>
      </div>
    </footer>
  );
}
