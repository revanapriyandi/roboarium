// Messages that wait until an agent comes by. It does so after every step.
interface Box {
  messages: string[];
  readAt?: number;
  isStopping: boolean;
}

export class Mailbox {
  private readonly boxes = new Map<string, Box>();

  private box(id: string): Box {
    const box = this.boxes.get(id) ?? { messages: [], isStopping: false };
    this.boxes.set(id, box);
    return box;
  }

  send(id: string, text: string): void {
    this.box(id).messages.push(text);
  }

  stop(id: string): void {
    this.box(id).isStopping = true;
  }

  waiting(id: string): number {
    return this.boxes.get(id)?.messages.length ?? 0;
  }

  readAt(id: string): number | undefined {
    return this.boxes.get(id)?.readAt;
  }

  isStopping(id: string): boolean {
    return this.boxes.get(id)?.isStopping ?? false;
  }

  /** Hands the messages over, once. */
  collect(id: string, now: number): string[] {
    const box = this.boxes.get(id);
    if (!box?.messages.length) return [];
    const { messages } = box;
    box.messages = [];
    box.readAt = now;
    return messages;
  }

  /** True once, for the agent that has to stop. */
  takeStop(id: string): boolean {
    const box = this.boxes.get(id);
    if (!box?.isStopping) return false;
    box.isStopping = false;
    return true;
  }

  /** What was meant for work that is over must not surprise the next one. */
  forgetStop(id: string): void {
    const box = this.boxes.get(id);
    if (box) box.isStopping = false;
  }
}
