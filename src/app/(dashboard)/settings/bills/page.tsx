import { createClient } from "@/lib/supabase/server";
import { BillsList } from "@/components/settings/BillsList";

export default async function BillsSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("household_id").eq("id", user!.id).single();
  const { data: bills } = await supabase
    .from("recurring_bills")
    .select("*, accounts(name), categories(name)")
    .order("due_day");
  const { data: accounts } = await supabase.from("accounts").select("id, name").order("name");
  const { data: categories } = await supabase.from("categories").select("id, name").order("name");
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Recurring bills</h2>
      <p className="text-sm text-muted-foreground">
        Fixed obligations with due dates. Shown in cash flow and weekly plan.
      </p>
      <BillsList
        householdId={profile?.household_id ?? ""}
        initialBills={bills ?? []}
        accounts={accounts ?? []}
        categories={categories ?? []}
      />
    </div>
  );
}
