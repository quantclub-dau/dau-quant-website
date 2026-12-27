import { hasKeys } from "@/lib/codeforces";
import { rounds, roster } from "@/lib/league-sync";
import type { Account } from "./Overview";
import LeaguePanel from "./LeaguePanel";

export default async function LeagueAdmin({ db }: { db: Account["db"] }) {
  const data = await Promise.all([roster(db), rounds(db)]).catch(() => null);
  if (!data)
    return (
      <section>
        <h2>Quant League</h2>
        <p role="alert">
          League data is unavailable. Verify migrations through 0004 and the
          database connection, then reload.
        </p>
      </section>
    );
  return (
    <LeaguePanel
      players={data[0]}
      rounds={data[1]}
      configured={hasKeys()}
      cron={Boolean(
        process.env.CRON_SECRET && process.env.SUPABASE_SERVICE_ROLE_KEY,
      )}
    />
  );
}
