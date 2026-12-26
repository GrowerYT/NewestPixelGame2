import type { ClientMessage, ServerMessage } from './Protocol.ts';

export type GameCommand = ClientMessage;
export type GameEvent = ServerMessage;
export type GameCommandHandler = (command: GameCommand) => void | Promise<void>;
export type GameEventListener = (event: GameEvent) => void;

export interface CommandTransportAdapter {
  send(command: GameCommand): void;
  subscribe(listener: GameEventListener): () => void;
}

/**
 * Typed in-process command & event bus connecting the client/UI layers
 * to the host-authoritative kernel. Supports an optional remote transport adapter
 * without changing any client or UI call sites.
 */
export class CommandBus {
  private readonly eventListeners = new Set<GameEventListener>();
  private readonly commandInterceptors = new Set<(command: GameCommand) => void>();
  private handler: GameCommandHandler | null = null;
  private adapter: CommandTransportAdapter | null = null;
  private adapterUnsub: (() => void) | null = null;

  bindHandler(handler: GameCommandHandler | null): void {
    this.handler = handler;
  }

  attachAdapter(adapter: CommandTransportAdapter | null): void {
    if (this.adapterUnsub) {
      this.adapterUnsub();
      this.adapterUnsub = null;
    }
    this.adapter = adapter;
    if (adapter) {
      this.adapterUnsub = adapter.subscribe((event) => {
        this.emitEvent(event);
      });
    }
  }

  dispatch(command: GameCommand): void {
    for (const interceptor of this.commandInterceptors) {
      interceptor(command);
    }
    if (this.adapter) {
      this.adapter.send(command);
      return;
    }
    if (this.handler) {
      void this.handler(command);
    }
  }

  onCommand(interceptor: (command: GameCommand) => void): () => void {
    this.commandInterceptors.add(interceptor);
    return () => {
      this.commandInterceptors.delete(interceptor);
    };
  }

  onEvent(listener: GameEventListener): () => void {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  emitEvent(event: GameEvent): void {
    for (const listener of this.eventListeners) {
      listener(event);
    }
  }

  dispose(): void {
    if (this.adapterUnsub) {
      this.adapterUnsub();
      this.adapterUnsub = null;
    }
    this.adapter = null;
    this.handler = null;
    this.eventListeners.clear();
    this.commandInterceptors.clear();
  }
}
