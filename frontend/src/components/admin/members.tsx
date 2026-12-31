"use client";

import { ConfirmButton } from "@/components/confirm-button";
import { Loaded } from "@/components/feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api, useAction, useApi, useMe } from "@/lib/api";
import { shortDate } from "@/lib/format";
import type { MemberStatus, User } from "@/lib/types";

const ORDER = { pending: 0, approved: 1, suspended: 2, rejected: 3 };
const STATUS: Record<MemberStatus, string> = {
  pending: "Asking to join",
  approved: "Member",
  suspended: "Suspended",
  rejected: "Declined",
};

type Change = { status?: User["status"]; role?: User["role"] };

function Actions({ user }: { user: User }) {
  const update = useAction(
    (change: Change) => api(`/admin/members/${user.id}`, "PATCH", change),
    { success: "Saved." },
  );
  const disabled = update.isPending;
  if (user.status !== "approved") {
    return (
      <>
        <Button size="sm" disabled={disabled} onClick={() => update.mutate({ status: "approved" })}>
          Approve
        </Button>
        {user.status === "pending" && (
          <Button
            size="sm"
            variant="outline"
            disabled={disabled}
            onClick={() => update.mutate({ status: "rejected" })}
          >
            Decline
          </Button>
        )}
      </>
    );
  }
  const admin = user.role === "admin";
  return (
    <>
      <ConfirmButton
        size="sm"
        variant="outline"
        disabled={disabled}
        question={admin ? `Remove admin access from ${user.full_name}?` : `Make ${user.full_name} an admin?`}
        detail={
          admin
            ? "They will stay a member of the Sangat."
            : "They will see all members and donations, and can approve what people write."
        }
        confirmLabel={admin ? "Remove admin" : "Make admin"}
        onConfirm={() => update.mutate({ role: admin ? "member" : "admin" })}
      >
        {admin ? "Remove admin" : "Make admin"}
      </ConfirmButton>
      <ConfirmButton
        size="sm"
        variant="ghost"
        disabled={disabled}
        question={`Suspend ${user.full_name}?`}
        detail="They will lose access to the members' pages until you approve them again."
        confirmLabel="Suspend"
        onConfirm={() => update.mutate({ status: "suspended" })}
      >
        Suspend
      </ConfirmButton>
    </>
  );
}

export function Members() {
  const { user: me } = useMe();
  const members = useApi<User[]>("/admin/members");
  return (
    <Loaded query={members} empty="No members yet.">
      {(items) => (
        <ul className="divide-y border-y">
          {items
            .toSorted((a, b) => ORDER[a.status] - ORDER[b.status])
            .map((user) => (
              <li key={user.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {user.full_name}
                    {user.role === "admin" && <Badge variant="secondary">Admin</Badge>}
                    {user.status !== "approved" && (
                      <Badge variant={user.status === "pending" ? "default" : "destructive"}>
                        {STATUS[user.status]}
                      </Badge>
                    )}
                  </p>
                  <p className="text-muted-foreground text-sm break-words">
                    {user.email}
                    {user.phone && ` · ${user.phone}`} · asked {shortDate(user.created_at)}
                  </p>
                  {user.introduction && <p className="mt-1 max-w-prose">“{user.introduction}”</p>}
                </div>
                {user.id !== me?.id && (
                  <div className="flex flex-wrap gap-2">
                    <Actions user={user} />
                  </div>
                )}
              </li>
            ))}
        </ul>
      )}
    </Loaded>
  );
}
