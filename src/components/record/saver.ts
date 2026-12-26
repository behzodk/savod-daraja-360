/**
 * Saving a note: a second ask for the same text joins the save already on its way, so leaving
 * the page right after typing waits for it and asks only if it failed.
 */
export function createSaver(initial: string) {
  let saved = initial;
  let pending: { value: string; done: Promise<boolean> } | null = null;
  return {
    dirty: (value: string) => value !== saved,
    save(value: string, send: (value: string) => Promise<unknown>): Promise<boolean> {
      if (value === saved) return Promise.resolve(true);
      if (pending?.value === value) return pending.done;
      const done = send(value).then(
        () => {
          saved = value;
          pending = null;
          return true;
        },
        () => {
          pending = null;
          return false;
        },
      );
      pending = { value, done };
      return done;
    },
  };
}
