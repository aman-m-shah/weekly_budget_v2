import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    redirect("/weekly");
  }
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-4">
      <h1 className="text-2xl font-semibold">Weekly Budget</h1>
      <p className="text-muted-foreground text-center max-w-sm">
        Plan your week, track cash flow, and manage debt — all in one place.
      </p>
      <div className="flex gap-4">
        <Link
          href="/login"
          className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:opacity-90"
        >
          Log in
        </Link>
        <Link
          href="/signup"
          className="px-4 py-2 rounded-md border border-border hover:bg-muted"
        >
          Sign up
        </Link>
      </div>
    </div>
  );
}
