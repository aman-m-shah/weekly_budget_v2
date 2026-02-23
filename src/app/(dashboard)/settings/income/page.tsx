import { createClient } from "@/lib/supabase/server";
import { IncomeList } from "@/components/settings/IncomeList";

export default async function IncomeSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("household_id").eq("id", user!.id).single();
  const { data: incomeSources } = await supabase
    .from("income_sources")
    .select("*, accounts(name)")
    .order("next_date");
  const { data: cashAccounts } = await supabase
    .from("accounts")
    .select("id, name")
    .eq("type", "cash")
    .order("name");
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Income sources</h2>
      <p className="text-sm text-muted-foreground">
        When does money come in? Used for the cash flow timeline.
      </p>
      <IncomeList
        householdId={profile?.household_id ?? ""}
        initialSources={incomeSources ?? []}
        cashAccounts={cashAccounts ?? []}
      />
    </div>
  );
}
