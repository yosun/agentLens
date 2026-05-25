import { NextRequest } from 'next/server';
import { ingestEmitter } from '@/lib/emitter';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(': connected\n\n'));

      const onEvent = (data: any) => {
        try {
          const formattedData = `data: ${JSON.stringify(data)}\n\n`;
          controller.enqueue(new TextEncoder().encode(formattedData));
        } catch (err) {
          // Ignore encode errors
        }
      };

      ingestEmitter.on('new_event', onEvent);

      req.signal.addEventListener('abort', () => {
        ingestEmitter.off('new_event', onEvent);
        try { controller.close(); } catch {}
      });
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
