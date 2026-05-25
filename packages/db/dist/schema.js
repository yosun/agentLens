import { pgTable, text, timestamp, integer, jsonb, index, doublePrecision } from 'drizzle-orm/pg-core';
export const runs = pgTable('runs', {
    id: text('id').primaryKey(),
    agentName: text('agent_name').notNull(),
    status: text('status').notNull(),
    startedAt: timestamp('started_at').defaultNow(),
    endedAt: timestamp('ended_at'),
    metadata: jsonb('metadata')
});
export const traces = pgTable('traces', {
    id: text('id').primaryKey(),
    runId: text('run_id').references(() => runs.id),
    type: text('type').notNull(), // 'llm', 'tool', 'state_transition'
    input: jsonb('input'),
    output: jsonb('output'),
    error: text('error'),
    latencyMs: integer('latency_ms'),
    timestamp: timestamp('timestamp').defaultNow(),
    tokens: jsonb('tokens'), // { input: number, output: number }
    model: text('model'),
    cost: doublePrecision('cost')
}, (table) => [
    index('run_id_idx').on(table.runId),
    index('timestamp_idx').on(table.timestamp)
]);
