import { getDb, runs, traces } from '@agentlens/db';
import { eq, desc } from 'drizzle-orm';
import Link from 'next/link';

export default async function RunPage({ params }: { params: { id: string } }) {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    return <div className="p-10 text-white font-mono text-center">Please configure DATABASE_URL to start AgentLens.</div>;
  }

  const { id } = await params;
  const db = getDb(dbUrl);
  const [run] = await db.select().from(runs).where(eq(runs.id, id));
  const runTraces = await db.select().from(traces).where(eq(traces.runId, id)).orderBy(desc(traces.timestamp));

  if (!run) {
    return <div className="p-10 text-white font-mono text-center">Run not found.</div>;
  }

  return (
    <div className="p-8">
      <header className="app-header mb-12 rounded-xl">
        <div>
          <Link href="/" className="text-sm text-glow-cyan hover:underline mb-2 inline-block">&larr; Back to Dashboard</Link>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-4">
            Run: <span className="font-mono text-glow-purple">{run.id}</span>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs px-3 py-1.5 bg-green-900/40 text-green-300 rounded-full border border-green-500/30">
            {run.status}
          </span>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8">
        <div className="glass-card">
          <h2 className="text-xl font-semibold mb-6 text-glow-cyan">Run Metadata</h2>
          <pre className="code-block text-white">
            {JSON.stringify(run.metadata || {}, null, 2)}
          </pre>
        </div>

        <div className="glass-card">
          <h2 className="text-xl font-semibold mb-6 text-glow-purple">Trace Timeline</h2>
          <div className="space-y-6">
            {runTraces.map(trace => (
              <div key={trace.id} className="relative pl-6 border-l-2 border-purple-900/50">
                <div className="absolute w-3 h-3 bg-purple-500 rounded-full -left-[7px] top-1.5 ring-4 ring-black shadow-[0_0_10px_rgba(138,43,226,0.8)]"></div>
                
                <div className="bg-black/40 rounded-lg p-4 border border-white/5 hover:border-purple-500/30 transition-colors">
                  <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xs px-2 py-1 bg-purple-900/30 text-purple-300 rounded-full uppercase tracking-wider border border-purple-500/20">
                        {trace.type}
                      </span>
                    </div>
                    <div className="flex gap-4 text-xs text-neutral-500">
                      {trace.latencyMs && <span>{trace.latencyMs}ms</span>}
                      {trace.model && <span>{trace.model}</span>}
                      {trace.cost && <span className="text-green-400">${trace.cost.toFixed(4)}</span>}
                    </div>
                  </div>

                  {trace.error && (
                    <div className="mb-4 p-3 bg-red-950/40 border border-red-900/50 text-red-400 text-sm rounded-md font-mono">
                      {trace.error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 mt-2">
                    <div className="code-block">
                      <div className="text-xs text-neutral-500 mb-2 uppercase tracking-widest border-b border-neutral-800 pb-2">Input</div>
                      <pre className="text-xs font-mono overflow-x-auto whitespace-pre-wrap">
                        {JSON.stringify(trace.input, null, 2)}
                      </pre>
                    </div>
                    <div className="code-block border-purple-900/30">
                      <div className="text-xs text-neutral-500 mb-2 uppercase tracking-widest border-b border-neutral-800 pb-2">Output</div>
                      <pre className="text-xs font-mono text-purple-400 overflow-x-auto whitespace-pre-wrap">
                        {trace.output ? JSON.stringify(trace.output, null, 2) : 'No output'}
                      </pre>
                    </div>
                  </div>

                </div>
              </div>
            ))}
            {runTraces.length === 0 && <div className="text-neutral-500 text-sm">No traces for this run.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
