"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { usePlaidLink } from "react-plaid-link";
import { formatCurrency } from "@/lib/utils";
import type { Account } from "@/lib/database.types";
import { cn } from "@/lib/utils";

export function AccountsList({
  householdId,
  initialAccounts,
  linkedAccountIds,
}: {
  householdId: string;
  initialAccounts: Account[];
  linkedAccountIds: Set<string>;
}) {
  const [accounts, setAccounts] = useState(initialAccounts);
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [linkingAccountId, setLinkingAccountId] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [localLinkedIds, setLocalLinkedIds] = useState<Set<string>>(new Set());
  const isLinked = (id: string) => linkedAccountIds.has(id) || localLinkedIds.has(id);

  const { open: openPlaidLink, ready: plaidReady } = usePlaidLink({
    token: linkToken,
    onSuccess: async (publicToken, metadata) => {
      if (!linkingAccountId) return;
      const plaidAccountId = metadata.accounts[0]?.id;
      if (!plaidAccountId) return;
      try {
        const exRes = await fetch("/api/plaid/exchange-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            public_token: publicToken,
            account_id: linkingAccountId,
            plaid_account_id: plaidAccountId,
          }),
        });
        if (!exRes.ok) return;
        setLocalLinkedIds((prev) => new Set(prev).add(linkingAccountId));
        const syncRes = await fetch("/api/plaid/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ account_id: linkingAccountId }),
        });
        if (syncRes.ok) refreshAccounts(setAccounts);
      } finally {
        setLinkToken(null);
        setLinkingAccountId(null);
      }
    },
  });

  useEffect(() => {
    if (linkToken && linkingAccountId && plaidReady) openPlaidLink();
  }, [linkToken, linkingAccountId, plaidReady, openPlaidLink]);

  async function handleLinkPlaid(accountId: string) {
    setLinkingAccountId(accountId);
    const res = await fetch("/api/plaid/create-link-token", { method: "POST" });
    const data = await res.json();
    if (data.link_token) setLinkToken(data.link_token);
    else setLinkingAccountId(null);
  }

  async function handleSync(accountId: string) {
    setSyncingId(accountId);
    try {
      await fetch("/api/plaid/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account_id: accountId }),
      });
    } finally {
      setSyncingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        {accounts.map((acc) => (
          <li
            key={acc.id}
            className={cn(
              "flex items-center justify-between p-3 rounded-lg border",
              acc.type === "credit" ? "border-l-4 border-l-destructive/50" : "border-l-4 border-l-success/50"
            )}
          >
            <div>
              <span className="font-medium">{acc.name}</span>
              <span className="ml-2 text-sm text-muted-foreground">({acc.type})</span>
              {isLinked(acc.id) && (
                <span className="ml-2 text-xs text-muted-foreground">· Plaid</span>
              )}
              <p className="text-sm text-muted-foreground mt-0.5">
                Balance: {formatCurrency(Number(acc.current_balance))}
                {acc.type === "credit" && acc.min_payment != null && (
                  <> · Min payment {formatCurrency(Number(acc.min_payment))}
                    {acc.min_payment_due_day != null && ` due day ${acc.min_payment_due_day}`}
                  </>
                )}
              </p>
            </div>
            <div className="flex gap-2 items-center">
              {isLinked(acc.id) ? (
                <button
                  type="button"
                  onClick={() => handleSync(acc.id)}
                  disabled={syncingId === acc.id}
                  className="text-sm text-muted-foreground hover:text-foreground disabled:opacity-50"
                >
                  {syncingId === acc.id ? "Syncing…" : "Sync now"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleLinkPlaid(acc.id)}
                  className="text-sm text-muted-foreground hover:text-foreground"
                >
                  Link with Plaid
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditing(editing === acc.id ? null : acc.id)}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Edit
              </button>
            </div>
          </li>
        ))}
      </ul>
      {editing && (
        <AccountForm
          account={accounts.find((a) => a.id === editing)!}
          householdId={householdId}
          onSuccess={() => {
            setEditing(null);
            refreshAccounts(setAccounts);
          }}
          onCancel={() => setEditing(null)}
        />
      )}
      {showForm ? (
        <AccountForm
          householdId={householdId}
          onSuccess={() => {
            setShowForm(false);
            refreshAccounts(setAccounts);
          }}
          onCancel={() => setShowForm(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="px-4 py-2 rounded-md border border-border hover:bg-muted"
        >
          Add account
        </button>
      )}
    </div>
  );
}

async function refreshAccounts(setAccounts: (a: Account[]) => void) {
  const supabase = createClient();
  const { data } = await supabase
    .from("accounts")
    .select("*")
    .order("type")
    .order("name");
  setAccounts(data ?? []);
}

function AccountForm({
  account,
  householdId,
  onSuccess,
  onCancel,
}: {
  account?: Account;
  householdId?: string;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(account?.name ?? "");
  const [type, setType] = useState<"cash" | "credit">(account?.type ?? "cash");
  const [currentBalance, setCurrentBalance] = useState(
    account != null ? String(account.current_balance) : "0"
  );
  const [creditLimit, setCreditLimit] = useState(
    account?.credit_limit != null ? String(account.credit_limit) : ""
  );
  const [minPayment, setMinPayment] = useState(
    account?.min_payment != null ? String(account.min_payment) : ""
  );
  const [minPaymentDueDay, setMinPaymentDueDay] = useState(
    account?.min_payment_due_day != null ? String(account.min_payment_due_day) : ""
  );
  const [targetExtraPaydown, setTargetExtraPaydown] = useState(
    account?.target_extra_paydown != null ? String(account.target_extra_paydown) : ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const supabase = createClient();
    const row = {
      name: name.trim(),
      type,
      current_balance: parseFloat(currentBalance) || 0,
      credit_limit: type === "credit" && creditLimit ? parseFloat(creditLimit) : null,
      min_payment: type === "credit" && minPayment ? parseFloat(minPayment) : null,
      min_payment_due_day:
        type === "credit" && minPaymentDueDay
          ? Math.min(31, Math.max(1, parseInt(minPaymentDueDay, 10)))
          : null,
      target_extra_paydown: type === "credit" && targetExtraPaydown ? parseFloat(targetExtraPaydown) : null,
    };
    if (account) {
      const { error: err } = await supabase.from("accounts").update(row).eq("id", account.id);
      if (err) {
        setError(err.message);
        setSaving(false);
        return;
      }
    } else {
      if (!householdId) {
        setError("Missing household");
        setSaving(false);
        return;
      }
      const { error: err } = await supabase.from("accounts").insert({ ...row, household_id: householdId });
      if (err) {
        setError(err.message);
        setSaving(false);
        return;
      }
    }
    setSaving(false);
    onSuccess();
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 rounded-lg border border-border space-y-3">
      <h3 className="font-medium">{account ? "Edit account" : "New account"}</h3>
      <div>
        <label className="block text-sm font-medium mb-1">Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="w-full px-3 py-2 rounded-md border border-input bg-background"
          placeholder="e.g. Joint Checking"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Type</label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as "cash" | "credit")}
          className="w-full px-3 py-2 rounded-md border border-input bg-background"
        >
          <option value="cash">Cash (bank account)</option>
          <option value="credit">Credit (card / LOC)</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">
          {type === "cash" ? "Current balance" : "Current balance (what you owe)"}
        </label>
        <input
          type="number"
          step="0.01"
          value={currentBalance}
          onChange={(e) => setCurrentBalance(e.target.value)}
          className="w-full px-3 py-2 rounded-md border border-input bg-background"
        />
      </div>
      {type === "credit" && (
        <>
          <div>
            <label className="block text-sm font-medium mb-1">Credit limit (optional)</label>
            <input
              type="number"
              step="0.01"
              value={creditLimit}
              onChange={(e) => setCreditLimit(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-input bg-background"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Minimum payment</label>
            <input
              type="number"
              step="0.01"
              value={minPayment}
              onChange={(e) => setMinPayment(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-input bg-background"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Minimum payment due day (1–31)</label>
            <input
              type="number"
              min={1}
              max={31}
              value={minPaymentDueDay}
              onChange={(e) => setMinPaymentDueDay(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-input bg-background"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Target extra paydown per month</label>
            <input
              type="number"
              step="0.01"
              value={targetExtraPaydown}
              onChange={(e) => setTargetExtraPaydown(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-input bg-background"
            />
          </div>
        </>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Saving…" : account ? "Save" : "Add"}
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-md border border-border hover:bg-muted">
          Cancel
        </button>
      </div>
    </form>
  );
}
