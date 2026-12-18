import { open } from 'node:fs/promises';

/**
 * Read one inclusive byte range in the local player. Seeking can abort the
 * HTTP request and cancel the stream while a disk read is still in progress.
 * A single owner closes the handle and stops all subsequent deliveries.
 */
export async function openLocalRange(path: string, start: number, end: number, signal: AbortSignal) {
  signal.throwIfAborted();
  const file = await open(path, 'r');
  let offset = start;
  let closing: Promise<void> | undefined;
  let onAbort: () => void;

  function release() {
    signal.removeEventListener('abort', onAbort);
    return (closing ??= file.close());
  }

  return new ReadableStream<Uint8Array>({
    start(controller) {
      onAbort = () => {
        if (closing) return;
        controller.error(signal.reason);
        void release().catch(() => undefined);
      };
      signal.addEventListener('abort', onAbort, { once: true });
      if (signal.aborted) onAbort();
    },
    async pull(controller) {
      if (closing) return;
      try {
        const bytes = new Uint8Array(Math.min(64 * 1024, end - offset + 1));
        const { bytesRead } = await file.read(bytes, 0, bytes.length, offset);
        if (closing) return;
        if (!bytesRead) throw Error('Se interrumpió la lectura del vídeo.');
        offset += bytesRead;
        controller.enqueue(bytes.subarray(0, bytesRead));
        if (offset > end) {
          controller.close();
          await release();
        }
      } catch (error) {
        if (closing) return;
        controller.error(error);
        await release();
      }
    },
    cancel: release,
  });
}
