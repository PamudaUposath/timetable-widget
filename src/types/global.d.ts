export {};

declare global {
  interface Window {
    timetable: {
      getSettings: () => Promise<unknown>;
      setSettings: (partial: unknown) => Promise<unknown>;
      minimize: () => Promise<void>;
      close: () => Promise<void>;
      toggleAlwaysOnTop: (value: boolean) => Promise<boolean>;
    };
  }
}
