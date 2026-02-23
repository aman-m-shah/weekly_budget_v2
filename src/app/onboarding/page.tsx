"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function OnboardingPage() {
  const [step, setStep] = useState<"choose" | "create" | "join">("choose");
  const [householdName, setHouseholdName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const run = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      await supabase.from("profiles").upsert(
        { id: user.id, email: user.email ?? undefined },
        { onConflict: "id" }
      );
    };
    run();
  }, [router]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Not signed in");
      setLoading(false);
      return;
    }
    const code = Math.random().toString(36).slice(2, 10).toUpperCase();
    const { data: household, error: insertErr } = await supabase
      .from("households")
      .insert({ name: householdName || "My Household", invite_code: code })
      .select("id")
      .single();
    if (insertErr) {
      setError(insertErr.message);
      setLoading(false);
      return;
    }
    await supabase.from("profiles").upsert({
      id: user.id,
      email: user.email,
      household_id: household.id,
    });
    setLoading(false);
    router.refresh();
    router.push("/weekly");
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Not signed in");
      setLoading(false);
      return;
    }
    const { data: household, error: findErr } = await supabase
      .from("households")
      .select("id")
      .eq("invite_code", inviteCode.trim().toUpperCase())
      .single();
    if (findErr || !household) {
      setError("Invalid invite code");
      setLoading(false);
      return;
    }
    await supabase.from("profiles").upsert({
      id: user.id,
      email: user.email,
      household_id: household.id,
    });
    setLoading(false);
    router.refresh();
    router.push("/weekly");
  }

  if (step === "choose") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-sm space-y-6">
          <h1 className="text-2xl font-semibold text-center">Set up your household</h1>
          <p className="text-muted-foreground text-center text-sm">
            Create a new household or join one with an invite code.
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={() => setStep("create")}
              className="w-full py-3 rounded-md border border-border hover:bg-muted"
            >
              Create new household
            </button>
            <button
              onClick={() => setStep("join")}
              className="w-full py-3 rounded-md border border-border hover:bg-muted"
            >
              Join with invite code
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === "create") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-sm space-y-6">
          <button
            type="button"
            onClick={() => setStep("choose")}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← Back
          </button>
          <h1 className="text-2xl font-semibold">Create household</h1>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium mb-1">
                Household name
              </label>
              <input
                id="name"
                type="text"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-input bg-background"
                placeholder="e.g. Smith Family"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 rounded-md bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Creating…" : "Create"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <button
          type="button"
          onClick={() => setStep("choose")}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back
        </button>
        <h1 className="text-2xl font-semibold">Join household</h1>
        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label htmlFor="code" className="block text-sm font-medium mb-1">
              Invite code
            </label>
            <input
              id="code"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-md border border-input bg-background uppercase"
              placeholder="ABC123XY"
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 rounded-md bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Joining…" : "Join"}
          </button>
        </form>
      </div>
    </div>
  );
}
