export interface ServerEvent {
  name: string;
  data: string;
}

const LARGEST = 32 * 1024 * 1024;

/** Reads server-sent events, which Node has no reader for. */
export async function* eventsOf(response: Response): AsyncGenerator<ServerEvent> {
  if (!response.body) return;
  const reader = new TextDecoder();
  let text = '';
  // The types of the browser do not know that a stream can be read like this.
  for await (const part of response.body as unknown as AsyncIterable<Uint8Array>) {
    text += reader.decode(part, { stream: true });
    if (text.length > LARGEST) throw new Error('Too large');
    const blocks = text.split('\n\n');
    text = blocks.pop() ?? '';
    for (const block of blocks) {
      const event = { name: 'message', data: '' };
      for (const line of block.split('\n')) {
        if (line.startsWith('event: ')) event.name = line.slice(7);
        if (line.startsWith('data: ')) event.data += line.slice(6);
      }
      if (event.data || event.name !== 'message') yield event;
    }
  }
}
