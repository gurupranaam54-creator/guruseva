import { ReviewBadge } from "@/components/feedback";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReviewStatus } from "@/lib/types";

/** Something a person wrote: a prayer request, an experience or an announcement. */
export function WrittenCard({
  title,
  byline,
  body,
  status = "approved",
  footer,
}: {
  title: string;
  byline: React.ReactNode;
  body: string;
  status?: ReviewStatus;
  footer?: React.ReactNode;
}) {
  return (
    <Card className="text-base">
      <CardHeader>
        <ReviewBadge status={status} />
        <CardTitle className="text-xl font-semibold">
          <h2>{title}</h2>
        </CardTitle>
        <p className="text-muted-foreground text-sm">{byline}</p>
      </CardHeader>
      <CardContent>
        <p className="max-w-prose break-words whitespace-pre-line">{body}</p>
      </CardContent>
      {footer && <CardFooter className="flex-wrap gap-3">{footer}</CardFooter>}
    </Card>
  );
}
