import { getDb, runs, traces } from '@agentlens/db';
import { desc } from 'drizzle-orm';
import { LiveDashboard } from '@/components/LiveDashboard';

export default async function Dashboard() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    return <div className="p-10 text-white font-mono text-center">Please configure DATABASE_URL to start AgentLens.</div>;
  }

  const db = getDb(dbUrl);
  // Fetch initial data
  const recentRuns = await db.select().from(runs).orderBy(desc(runs.startedAt)).limit(20);
  const recentTraces = await db.select().from(traces).orderBy(desc(traces.timestamp)).limit(50);

  return (
    <LiveDashboard 
      initialRuns={recentRuns} 
      initialTraces={recentTraces} 
    />
  );
}
