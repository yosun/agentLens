import { NextRequest, NextResponse } from 'next/server';
import { getDb, runs, traces } from '@agentlens/db';
import { ingestEmitter } from '@/lib/emitter';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) {
      return NextResponse.json({ error: 'DATABASE_URL not configured' }, { status: 500 });
    }

    const db = getDb(dbUrl);

    if (body.type === 'run_start') {
      await db.insert(runs).values({
        id: body.runId,
        agentName: body.agentName,
        status: 'running',
        metadata: body.metadata || {},
      }).onConflictDoNothing();
      ingestEmitter.emit('new_event', { type: 'run_start', data: body });
    } else if (body.type === 'trace') {
      const traceId = Math.random().toString(36).substring(7);
      await db.insert(traces).values({
        id: traceId,
        runId: body.runId,
        type: body.traceType,
        input: body.input,
        output: body.output,
        error: body.error,
        latencyMs: body.latencyMs,
        tokens: body.tokens,
        model: body.model,
        cost: body.cost
      });
      ingestEmitter.emit('new_event', { type: 'trace', data: { id: traceId, ...body } });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Ingest Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
