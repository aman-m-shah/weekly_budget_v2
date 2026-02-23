import { createClient } from "@/lib/supabase/server";
import { plaidClient } from "@/lib/plaid";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("household_id")
    .eq("id", user.id)
    .single();
  if (!profile?.household_id) {
    return NextResponse.json({ error: "No household" }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const accountId = (body as { account_id?: string }).account_id as string | undefined;

  let connections: { account_id: string; plaid_access_token: string; plaid_account_id: string; cursor: string | null }[];
  if (accountId) {
    const { data, error } = await supabase
      .from("plaid_connections")
      .select("account_id, plaid_access_token, plaid_account_id, cursor")
      .eq("account_id", accountId)
      .single();
    if (error || !data) {
      return NextResponse.json({ error: "Plaid connection not found" }, { status: 404 });
    }
    connections = [data as { account_id: string; plaid_access_token: string; plaid_account_id: string; cursor: string | null }];
  } else {
    const { data } = await supabase
      .from("plaid_connections")
      .select("account_id, plaid_access_token, plaid_account_id, cursor");
    connections = (data ?? []) as { account_id: string; plaid_access_token: string; plaid_account_id: string; cursor: string | null }[];
  }

  let totalAdded = 0;
  for (const conn of connections) {
    let cursor = conn.cursor;
    let hasMore = true;
    while (hasMore) {
      const response = await plaidClient.transactionsSync({
        access_token: conn.plaid_access_token,
        cursor: cursor ?? undefined,
      });
      const { added, modified, removed } = response.data;
      cursor = response.data.next_cursor;
      hasMore = response.data.has_more;

      for (const tx of added) {
        if (tx.account_id !== conn.plaid_account_id) continue;
        const amount = Math.abs(tx.amount);
        const isOutflow = tx.amount < 0;
        const { error: insertErr } = await supabase.from("transactions").insert({
          household_id: profile.household_id,
          account_id: conn.account_id,
          amount: amount,
          date: tx.date,
          memo: tx.name ?? tx.merchant_name ?? null,
          type: isOutflow ? "expense" : "income",
          source: "plaid",
          plaid_transaction_id: tx.transaction_id,
        });
        if (!insertErr) totalAdded++;
      }

      if (cursor) {
        await supabase
          .from("plaid_connections")
          .update({ cursor, updated_at: new Date().toISOString() })
          .eq("account_id", conn.account_id);
      }
    }
  }

  return NextResponse.json({ ok: true, added: totalAdded });
}
