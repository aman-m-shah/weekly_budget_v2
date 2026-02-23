import { createClient } from "@/lib/supabase/server";
import { AccountsList } from "@/components/settings/AccountsList";

export default async function AccountsSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("household_id").eq("id", user!.id).single();
  const { data: accounts } = await supabase
    .from("accounts")
    .select("*")
    .order("type", { ascending: true })
    .order("name");
  const { data: plaidConnections } = await supabase
    .from("plaid_connections")
    .select("account_id");
  const linkedAccountIds = new Set((plaidConnections ?? []).map((c) => c.account_id));
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Accounts</h2>
      <p className="text-sm text-muted-foreground">
        Add bank accounts (cash) and credit cards. Link with Plaid to sync transactions automatically.
      </p>
      <AccountsList
        householdId={profile?.household_id ?? ""}
        initialAccounts={accounts ?? []}
        linkedAccountIds={linkedAccountIds}
      />
    </div>
  );
}
