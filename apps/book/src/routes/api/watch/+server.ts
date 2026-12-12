import { currentSourceMode } from '../../../lib/server/source-mode';
import { subscribe } from '../../../lib/server/watch';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ request }) => {
  if (currentSourceMode() !== 'project') return new Response('Not found', { status: 404 });
  const encoder = new TextEncoder();
  let closed = false;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let unsubscribe: () => void = () => undefined;

  const cleanup = () => {
    if (closed) return;
    closed = true;
    if (heartbeat) clearInterval(heartbeat);
    unsubscribe();
  };

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const enqueue = (chunk: Uint8Array) => {
        if (closed) return;
        try {
          controller.enqueue(chunk);
        } catch {
          cleanup();
        }
      };
      enqueue(encoder.encode(': connected\n\n'));
      heartbeat = setInterval(() => enqueue(encoder.encode(': ping\n\n')), 25_000);
      void subscribe(() => enqueue(encoder.encode('data: changed\n\n'))).then((stop) => {
        if (closed) stop();
        else unsubscribe = stop;
      });
      request.signal.addEventListener('abort', () => {
        cleanup();
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
};
