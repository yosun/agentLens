import { getDb, runs, traces } from '@agentlens/db';
import { desc } from 'drizzle-orm';

export default async function Dashboard() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    return <div className="p-10 text-white">DATABASE_URL not configured.</div>;
  }

  const db = getDb(dbUrl);
  // Fetch latest runs
  const recentRuns = await db.select().from(runs).orderBy(desc(runs.startedAt)).limit(10);
  const recentTraces = await db.select().from(traces).orderBy(desc(traces.timestamp)).limit(50);

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8 font-sans">
      <header className="mb-12 border-b border-neutral-800 pb-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
          AgentLens
        </h1>
        <div className="text-sm text-neutral-400">
          Tracking {recentRuns.length} runs and {recentTraces.length} traces
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 border border-neutral-800 rounded-xl p-6 bg-neutral-900/50 backdrop-blur-sm">
          <h2 className="text-xl font-semibold mb-6">Recent Runs</h2>
          <div className="space-y-4">
            {recentRuns.map(run => (
              <div key={run.id} className="p-4 rounded-lg bg-neutral-800 hover:bg-neutral-700 transition cursor-pointer">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono text-sm text-blue-400">{run.id}</span>
                  <span className="text-xs px-2 py-1 bg-green-900 text-green-300 rounded-full">{run.status}</span>
                </div>
                <div className="text-sm font-medium">{run.agentName}</div>
                <div className="text-xs text-neutral-500 mt-2">
                  {run.startedAt ? new Date(run.startedAt).toLocaleString() : 'Unknown time'}
                </div>
              </div>
            ))}
            {recentRuns.length === 0 && <div className="text-neutral-500 text-sm">No runs recorded yet.</div>}
          </div>
        </div>

        <div className="lg:col-span-2 border border-neutral-800 rounded-xl p-6 bg-neutral-900/50 backdrop-blur-sm">
          <h2 className="text-xl font-semibold mb-6">Trace Timeline</h2>
          <div className="space-y-6">
            {recentTraces.map(trace => (
              <div key={trace.id} className="relative pl-6 border-l-2 border-neutral-700">
                <div className="absolute w-3 h-3 bg-indigo-500 rounded-full -left-[7px] top-1.5 ring-4 ring-neutral-950"></div>
                
                <div className="bg-neutral-800 rounded-lg p-4 shadow-lg">
                  <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-mono text-neutral-400">Run: {trace.runId}</span>
                      <span className="text-xs px-2 py-1 bg-blue-900 text-blue-300 rounded-full uppercase tracking-wider">
                        {trace.type}
                      </span>
                    </div>
                    <span className="text-xs text-neutral-500">{trace.latencyMs}ms</span>
                  </div>

                  {trace.error && (
                    <div className="mb-4 p-3 bg-red-950 border border-red-900 text-red-400 text-sm rounded-md font-mono">
                      {trace.error}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div className="bg-neutral-950 rounded p-3">
                      <div className="text-xs text-neutral-500 mb-1 uppercase tracking-widest">Input</div>
                      <pre className="text-xs font-mono text-neutral-300 overflow-x-auto whitespace-pre-wrap max-h-40">
                        {JSON.stringify(trace.input, null, 2)}
                      </pre>
                    </div>
                    <div className="bg-neutral-950 rounded p-3">
                      <div className="text-xs text-neutral-500 mb-1 uppercase tracking-widest">Output</div>
                      <pre className="text-xs font-mono text-green-400 overflow-x-auto whitespace-pre-wrap max-h-40">
                        {trace.output ? JSON.stringify(trace.output, null, 2) : 'No output'}
                      </pre>
                    </div>
                  </div>

                </div>
              </div>
            ))}
            {recentTraces.length === 0 && <div className="text-neutral-500 text-sm">No traces recorded yet. Send a query via the AgentLens SDK to test!</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
