"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Run = exports.AgentLens = void 0;
class AgentLens {
    host;
    constructor(config) {
        this.host = config?.host || process.env.AGENTLENS_HOST || 'http://localhost:3000';
    }
    startRun(agentName, metadata) {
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
exports.AgentLens = AgentLens;
class Run {
    id;
    host;
    constructor(id, host) {
        this.id = id;
        this.host = host;
    }
    logLLMTrace(params) {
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
    logTool(params) {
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
    logState(state) {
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
exports.Run = Run;
