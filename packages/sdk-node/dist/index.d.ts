export declare class AgentLens {
    private host;
    constructor(config?: {
        host?: string;
    });
    startRun(agentName: string, metadata?: Record<string, any>): Run;
}
export declare class Run {
    id: string;
    private host;
    constructor(id: string, host: string);
    logLLMTrace(params: {
        model: string;
        provider?: string;
        input: any;
        output?: any;
        error?: any;
        latencyMs?: number;
        tokens?: {
            input: number;
            output: number;
        };
        cost?: number;
    }): void;
    logTool(params: {
        name: string;
        input: any;
        output?: any;
        error?: any;
        latencyMs?: number;
    }): void;
    logState(state: any): void;
}
