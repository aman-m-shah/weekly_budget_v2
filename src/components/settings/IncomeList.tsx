"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/utils";

type IncomeSourceRow = {
  id: string;
  household_id: string;
  name: string;
  amount: number;
  frequency: string;
  next_date: string;
  account_id: string;
  accounts: { name: string } | null;
};

export function IncomeList({
  householdId,
  initialSources,
  cashAccounts,
}: {
  householdId: string;
  initialSources: IncomeSourceRow[];
  cashAccounts: { id: string; name: string }[];
}) {
  const [sources, setSources] = useState(initialSources);
  const [showForm, setShowForm] = useState(false);

  async function refresh() {
    const supabase = createClient();
    const { data } = await supabase
      .from("income_sources")
      .select("*, accounts(name)")
      .order("next_date");
    setSources(data ?? []);
  }

  const frequencyLabel: Record<string, string> = {
    weekly: "Weekly",
    biweekly: "Biweekly",
    semimonthly: "Twice a month",
    monthly: "Monthly",
  };

  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        {sources.map((s) => (
          <li key={s.id} className="flex items-center justify-between p-3 rounded-lg border border-border">
            <div>
              <span className="font-medium">{s.name}</span>
              <p className="text-sm text-muted-foreground">
                {formatCurrency(Number(s.amount))} {frequencyLabel[s.frequency] ?? s.frequency} · Next: {s.next_date} → {s.accounts?.name ?? "—"}
              </p>
            </div>
          </li>
        ))}
      </ul>
      {showForm ? (
        <IncomeForm
          householdId={householdId}
          cashAccounts={cashAccounts}
          onSuccess={() => {
            setShowForm(false);
            refresh();
          }}
          onCancel={() => setShowForm(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="px-4 py-2 rounded-md border border-border hover:bg-muted"
        >
          Add income source
        </button>
      )}
    </div>
  );
}

function IncomeForm({
  householdId,
  cashAccounts,
  onSuccess,
  onCancel,
}: {
  householdId: string;
  cashAccounts: { id: string; name: string }[];
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<"weekly" | "biweekly" | "semimonthly" | "monthly">("biweekly");
  const [nextDate, setNextDate] = useState("");
  const [accountId, setAccountId] = useState(cashAccounts[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const supabase = createClient();
    const { error: err } = await supabase.from("income_sources").insert({
      household_id: householdId,
      name: name.trim(),
      amount: parseFloat(amount) || 0,
      frequency,
      next_date: nextDate,
      account_id: accountId,
    });
    if (err) {
      setError(err.message);
      setSaving(false);
      return;
    }
    setSaving(false);
    onSuccess();
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 rounded-lg border border-border space-y-3">
      <h3 className="font-medium">New income source</h3>
      <div>
        <label className="block text-sm font-medium mb-1">Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="w-full px-3 py-2 rounded-md border border-input bg-background"
          placeholder="e.g. Paycheck"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Amount</label>
        <input
          type="number"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
          className="w-full px-3 py-2 rounded-md border border-input bg-background"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Frequency</label>
        <select
          value={frequency}
          onChange={(e) => setFrequency(e.target.value as "weekly" | "biweekly" | "semimonthly" | "monthly")}
          className="w-full px-3 py-2 rounded-md border border-input bg-background"
        >
          <option value="weekly">Weekly</option>
          <option value="biweekly">Biweekly</option>
          <option value="semimonthly">Twice a month</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Next date</label>
        <input
          type="date"
          value={nextDate}
          onChange={(e) => setNextDate(e.target.value)}
          required
          className="w-full px-3 py-2 rounded-md border border-input bg-background"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Deposits to</label>
        <select
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
          className="w-full px-3 py-2 rounded-md border border-input bg-background"
        >
          {cashAccounts.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50">
          Add
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-md border border-border hover:bg-muted">Cancel</button>
      </div>
    </form>
  );
}
