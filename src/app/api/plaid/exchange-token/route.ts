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
  const body = await request.json();
  const { public_token, account_id: ourAccountId, plaid_account_id: plaidAccountId } = body as {
    public_token: string;
    account_id: string;
    plaid_account_id: string;
  };
  if (!public_token || !ourAccountId || !plaidAccountId) {
    return NextResponse.json(
      { error: "Missing public_token, account_id, or plaid_account_id" },
      { status: 400 }
    );
  }

  const { data: account } = await supabase
    .from("accounts")
    .select("id, household_id")
    .eq("id", ourAccountId)
    .single();
  if (!account) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("household_id")
    .eq("id", user.id)
    .single();
  if (profile?.household_id !== account.household_id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const exchangeResponse = await plaidClient.itemPublicTokenExchange({
      public_token,
    });
    const accessToken = exchangeResponse.data.access_token;
    const itemId = exchangeResponse.data.item_id;

    await supabase.from("plaid_connections").upsert(
      {
        account_id: ourAccountId,
        plaid_item_id: itemId,
        plaid_account_id: plaidAccountId,
        plaid_access_token: accessToken,
        cursor: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "account_id" }
    );

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Exchange failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
