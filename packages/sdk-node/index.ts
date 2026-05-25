export class AgentLens {
    private host: string;
    
    constructor(config?: { host?: string }) {
      this.host = config?.host || process.env.AGENTLENS_HOST || 'http://localhost:3000';
    }
  
    startRun(agentName: string, metadata?: Record<string, any>) {
      const runId = Math.random().toString(36).substring(7);
      
      // Async fire and forget
      fetch(`${this.host}/api/ingest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'run_start', runId, agentName, metadata })
      }).catch(err => console.error('[AgentLens] Ingest Error:', err));

      return new Run(runId, this.host);
    }
}
  
export class Run {
    constructor(public id: string, private host: string) {}

    logLLMTrace(params: {
        model: string;
        provider?: string;
        input: any;
        output?: any;
        error?: any;
        latencyMs?: number;
        tokens?: { input: number; output: number };
        cost?: number;
    }) {
        fetch(`${this.host}/api/ingest`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                type: 'trace', 
                traceType: 'llm',
                runId: this.id, 
                ...params 
            })
        }).catch(err => console.error('[AgentLens] Trace Error:', err));
    }

    logTool(params: {
        name: string;
        input: any;
        output?: any;
        error?: any;
        latencyMs?: number;
    }) {
        fetch(`${this.host}/api/ingest`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                type: 'trace', 
                traceType: 'tool',
                runId: this.id,
                input: { tool: params.name, args: params.input },
                output: params.output,
                error: params.error,
                latencyMs: params.latencyMs
            })
        }).catch(err => console.error('[AgentLens] Trace Error:', err));
    }

    logState(state: any) {
        fetch(`${this.host}/api/ingest`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                type: 'trace', 
                traceType: 'state_transition',
                runId: this.id, 
                input: state
            })
        }).catch(err => console.error('[AgentLens] Trace Error:', err));
    }
}
