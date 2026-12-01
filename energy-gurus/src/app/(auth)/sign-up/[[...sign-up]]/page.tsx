import { SignUp } from "@clerk/nextjs";
import { AlertCircle, Lock, ArrowRight } from "lucide-react";
import Link from "next/link";

export default async function SignUpPage({
  searchParams,
}: {
  params: Promise<Record<string, never>>;
  searchParams: Promise<{ error?: string; __clerk_ticket?: string }>;
}) {
  const { error, __clerk_ticket } = await searchParams;

  let errorMessage = null;
  if (error === "not_invited") {
    errorMessage = "You are not the part of organization please contact website administrator.";
  } else if (error === "removed") {
    errorMessage = "You are no longer part of organization.";
  }

  if (!__clerk_ticket) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] py-12 px-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-line shadow-sm p-8 text-center space-y-5">
          <div className="w-14 h-14 bg-amber/15 text-amber-deep rounded-2xl flex items-center justify-center mx-auto border border-amber/25">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-space-grotesk text-2xl font-bold text-navy-deep tracking-tight">
              Invitation Required
            </h1>
            <p className="text-sm text-slate-custom leading-relaxed">
              EnergyGurus is an invitation-only platform. Please open the invitation link sent to your email address, or sign in if you already have an account.
            </p>
          </div>
          <Link
            href="/sign-in"
            className="inline-flex items-center justify-center gap-2 w-full h-11 rounded-xl bg-navy-deep hover:bg-navy-deep/90 text-white text-sm font-bold transition-colors"
          >
            <span>Go to Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] py-12 px-4">
      {errorMessage && (
        <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 flex items-center gap-3 max-w-md w-full shadow-sm animate-in fade-in slide-in-from-top-4">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{errorMessage}</p>
        </div>
      )}
      <SignUp routing="path" path={`/sign-up`} signInUrl={`/sign-in`} />
    </div>
  );
}
