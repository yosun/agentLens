'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export function LiveDashboard({ initialRuns, initialTraces }: { initialRuns: any[], initialTraces: any[] }) {
  const [runs, setRuns] = useState(initialRuns);
  const [traces, setTraces] = useState(initialTraces);
  const [status, setStatus] = useState('Connecting...');

  useEffect(() => {
    const es = new EventSource('/api/stream');

    es.onopen = () => {
      setStatus('Live');
    };

    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'run_start') {
          setRuns(prev => [payload.data, ...prev].slice(0, 50));
        } else if (payload.type === 'trace') {
          setTraces(prev => [payload.data, ...prev].slice(0, 100));
        }
      } catch (err) {}
    };

    es.onerror = () => {
      setStatus('Reconnecting...');
    };

    return () => {
      es.close();
    };
  }, []);

  return (
    <div className="p-8">
      <header className="app-header mb-12 rounded-xl">
        <h1 className="text-3xl font-bold tracking-tight text-glow-cyan">
          AgentLens
        </h1>
        <div className="flex items-center gap-3">
          <div className="text-sm var(--text-secondary)">
            <span className={status === 'Live' ? 'text-glow-green' : 'text-glow-red'}>{status}</span>
          </div>
          {status === 'Live' && <div className="pulse-dot"></div>}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 glass-card">
          <h2 className="text-xl font-semibold mb-6 text-glow-purple">Active Runs</h2>
          <div className="space-y-4">
            {runs.map(run => (
              <Link href={`/run/${run.id}`} key={run.id}>
                <div className="p-4 rounded-lg bg-neutral-900/50 hover:bg-neutral-800 transition cursor-pointer border border-neutral-800 mb-3 trace-enter">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-mono text-sm text-glow-cyan">{run.id}</span>
                    <span className="text-xs px-2 py-1 bg-purple-900/40 text-purple-300 rounded-full border border-purple-500/30">{run.status}</span>
                  </div>
                  <div className="text-sm font-medium">{run.agentName}</div>
                  <div className="text-xs text-neutral-500 mt-2">
                    {run.startedAt ? new Date(run.startedAt).toLocaleString() : 'Just now'}
                  </div>
                </div>
              </Link>
            ))}
            {runs.length === 0 && <div className="text-neutral-500 text-sm">Waiting for telemetry...</div>}
          </div>
        </div>

        <div className="lg:col-span-2 glass-card">
          <h2 className="text-xl font-semibold mb-6 text-glow-cyan">Live Telemetry</h2>
          <div className="space-y-6">
            {traces.map(trace => (
              <div key={trace.id} className="relative pl-6 border-l-2 border-cyan-900/50 trace-enter">
                <div className="absolute w-3 h-3 bg-cyan-500 rounded-full -left-[7px] top-1.5 ring-4 ring-black shadow-[0_0_10px_rgba(0,240,255,0.8)]"></div>
                
                <div className="bg-black/40 rounded-lg p-4 border border-white/5 hover:border-cyan-500/30 transition-colors">
                  <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-mono text-neutral-400">Run: <Link href={`/run/${trace.runId}`} className="text-glow-cyan hover:underline">{trace.runId}</Link></span>
                      <span className="text-xs px-2 py-1 bg-cyan-900/30 text-cyan-300 rounded-full uppercase tracking-wider border border-cyan-500/20">
                        {trace.type}
                      </span>
                    </div>
                    <span className="text-xs text-neutral-500">{trace.latencyMs}ms</span>
                  </div>

                  {trace.error && (
                    <div className="mb-4 p-3 bg-red-950/40 border border-red-900/50 text-red-400 text-sm rounded-md font-mono">
                      {trace.error}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div className="code-block">
                      <div className="text-xs text-neutral-500 mb-2 uppercase tracking-widest border-b border-neutral-800 pb-2">Input</div>
                      <pre className="text-xs font-mono overflow-x-auto whitespace-pre-wrap max-h-40">
                        {JSON.stringify(trace.input, null, 2)}
                      </pre>
                    </div>
                    <div className="code-block border-purple-900/30">
                      <div className="text-xs text-neutral-500 mb-2 uppercase tracking-widest border-b border-neutral-800 pb-2">Output</div>
                      <pre className="text-xs font-mono text-purple-400 overflow-x-auto whitespace-pre-wrap max-h-40">
                        {trace.output ? JSON.stringify(trace.output, null, 2) : 'No output'}
                      </pre>
                    </div>
                  </div>

                </div>
              </div>
            ))}
            {traces.length === 0 && <div className="text-neutral-500 text-sm">Listening for traces...</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
