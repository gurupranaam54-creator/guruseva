import Link from "next/link";

import { Notice } from "@/components/feedback";
import { Logo } from "@/components/site/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="content" className="shell grid flex-1 content-center justify-items-center gap-10 py-16">
      <Logo />
      <Notice
        title="We could not find that page"
        action={
          <Button nativeButton={false} render={<Link href="/" />}>
            Return home
          </Button>
        }
      >
        It may have moved, or the link may be incomplete.
      </Notice>
    </main>
  );
}
