export interface HomeAssistant {
  config: { unit_system: { temperature: string } };
  connection: {
    subscribeMessage<T>(
      callback: (message: T) => void,
      message: Record<string, unknown>,
      options?: { resubscribe?: boolean },
    ): Promise<() => Promise<void>>;
    addEventListener(event: "ready" | "disconnected", listener: () => void): void;
    removeEventListener(event: "ready" | "disconnected", listener: () => void): void;
  };
  callWS<T>(message: Record<string, unknown>): Promise<T>;
}
