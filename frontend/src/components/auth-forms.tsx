"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { LongTextField, readForm, SubmitButton, TextField } from "@/components/form";
import { Panel } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { api, useAction, useSiteConfig } from "@/lib/api";
import type { User } from "@/lib/types";

type Values = Record<string, string>;
interface Reply {
  message: string;
}

const link = "font-bold underline underline-offset-4";
const PASSWORD_RULES = { minLength: 10, maxLength: 128, required: true };
const PASSWORD_HINT = "At least 10 characters. A short sentence is easy to remember.";

function GoogleButton() {
  const config = useSiteConfig();
  if (!config?.google_enabled) return null;
  return (
    <>
      <Button
        variant="outline"
        className="w-full"
        nativeButton={false}
        // A full page visit: this leaves our site for Google.
        render={<a href="/api/auth/google/start" />}
      >
        Continue with Google
      </Button>
      <p className="text-muted-foreground my-5 text-center text-base">or use your email</p>
    </>
  );
}

function Done({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Panel role="status" className="text-center">
      <h2 className="mb-3 text-3xl">{title}</h2>
      {children}
    </Panel>
  );
}

export function LoginForm() {
  const router = useRouter();
  const googleFailed = useSearchParams().get("error") === "google";
  const login = useAction((values: Values) => api<User>("/auth/login", "POST", values), {
    onSuccess: () => router.push("/members"),
  });
  return (
    <Panel>
      {googleFailed && (
        <p role="alert" className="bg-cream mb-5 rounded-lg px-4 py-3">
          Google sign-in did not finish. Please try again.
        </p>
      )}
      <GoogleButton />
      <form className="grid gap-5" onSubmit={(e) => login.mutate(readForm(e))}>
        <TextField label="Email" name="email" type="email" autoComplete="email" required />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <SubmitButton pending={login.isPending}>Sign in</SubmitButton>
      </form>
      <div className="mt-6 grid gap-2">
        <Link href="/forgot-password" className={link}>
          I forgot my password
        </Link>
        <p>
          New here?{" "}
          <Link href="/register" className={link}>
            Ask to join the Sangat
          </Link>
        </p>
      </div>
    </Panel>
  );
}

export function RegisterForm() {
  const register = useAction((values: Values) => api<Reply>("/auth/register", "POST", values));
  if (register.isSuccess) {
    return (
      <Done title="Please check your email">
        <p>
          We sent you a link to confirm your address. After that, an admin will review your request
          to join.
        </p>
      </Done>
    );
  }
  return (
    <Panel>
      <GoogleButton />
      <form className="grid gap-5" onSubmit={(e) => register.mutate(readForm(e))}>
        <TextField
          label="Your name"
          name="full_name"
          autoComplete="name"
          required
          minLength={2}
          maxLength={120}
        />
        <TextField label="Email" name="email" type="email" autoComplete="email" required />
        <TextField
          label="Phone (optional)"
          name="phone"
          type="tel"
          autoComplete="tel"
          maxLength={40}
        />
        <LongTextField
          label="How do you know the Sangat? (optional)"
          name="introduction"
          maxLength={1000}
          hint="Only admins see this. It helps us recognise you."
        />
        <TextField
          label="Choose a password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          {...PASSWORD_RULES}
        />
        <SubmitButton pending={register.isPending}>Ask to join</SubmitButton>
      </form>
    </Panel>
  );
}

export function VerifyEmail() {
  const token = useSearchParams().get("token") ?? "";
  // Needs a click, because some email scanners open links and would use it up.
  const verify = useAction(() => api<Reply>("/auth/verify-email", "POST", { token }));
  if (verify.isSuccess) {
    return (
      <Done title="Your email is confirmed">
        <p>An admin will now review your request. You can sign in at any time to check.</p>
        <Button className="mt-6" nativeButton={false} render={<Link href="/login" />}>
          Sign in
        </Button>
      </Done>
    );
  }
  return (
    <Panel className="text-center">
      <p className="mb-6">Press the button to finish confirming your email address.</p>
      <Button disabled={!token || verify.isPending} onClick={() => verify.mutate()}>
        Confirm my email
      </Button>
      {verify.isError && (
        <p className="mt-5">
          {verify.error.message}{" "}
          <Link href="/register" className={link}>
            Get a new link
          </Link>
        </p>
      )}
    </Panel>
  );
}

export function ForgotPasswordForm() {
  const request = useAction((values: Values) => api<Reply>("/auth/forgot-password", "POST", values));
  if (request.isSuccess) {
    return (
      <Done title="Please check your email">
        <p>If there is an account for that address, a link to choose a new password is on its way.</p>
      </Done>
    );
  }
  return (
    <Panel>
      <form className="grid gap-5" onSubmit={(e) => request.mutate(readForm(e))}>
        <TextField label="Email" name="email" type="email" autoComplete="email" required />
        <SubmitButton pending={request.isPending}>Send me a link</SubmitButton>
      </form>
    </Panel>
  );
}

export function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [mismatch, setMismatch] = useState(false);
  const reset = useAction((password: string) =>
    api<Reply>("/auth/reset-password", "POST", { token, password }),
  );
  if (reset.isSuccess) {
    return (
      <Done title="Your password is changed">
        <Button nativeButton={false} render={<Link href="/login" />}>
          Sign in
        </Button>
      </Done>
    );
  }
  return (
    <Panel>
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          const { password, repeat } = readForm(e);
          setMismatch(password !== repeat);
          if (password === repeat) reset.mutate(password);
        }}
      >
        <TextField
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          {...PASSWORD_RULES}
        />
        <TextField
          label="Repeat the new password"
          name="repeat"
          type="password"
          autoComplete="new-password"
          aria-invalid={mismatch}
          {...PASSWORD_RULES}
        />
        {mismatch && <p role="alert">The two passwords are different.</p>}
        <SubmitButton pending={reset.isPending}>Save new password</SubmitButton>
      </form>
    </Panel>
  );
}
