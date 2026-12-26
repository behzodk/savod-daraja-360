/**
 * Runs one hook or hook component without a DOM. A test file mocks "react" with `hooks`:
 * vi.mock("react", async (real) => ({ ...(await real()), ...(await import("...")).hooks }));
 */
interface Slot {
  value?: unknown;
  deps?: unknown[];
  clean?: void | (() => void);
}

let slots: Slot[] = [];
let at = 0;
let dirty = false;
let effects: (() => void)[] = [];

const changed = (a?: unknown[], b?: unknown[]) =>
  !a || !b || a.length !== b.length || a.some((value, i) => !Object.is(value, b[i]));

const slot = () => (slots[at++] ??= {});

function useState(initial: unknown) {
  const s = slot();
  if (!("value" in s)) s.value = typeof initial === "function" ? initial() : initial;
  const set = (next: unknown) => {
    const value = typeof next === "function" ? next(s.value) : next;
    if (!Object.is(value, s.value)) {
      s.value = value;
      dirty = true;
    }
  };
  return [s.value, set];
}

function memo(make: () => unknown, deps: unknown[]) {
  const s = slot();
  if (changed(s.deps, deps)) {
    s.value = make();
    s.deps = deps;
  }
  return s.value;
}

export const hooks = {
  useState,
  useMemo: memo,
  useCallback: (fn: unknown, deps: unknown[]) => memo(() => fn, deps),
  useRef: (initial: unknown) => memo(() => ({ current: initial }), []),
  useReducer(
    reducer: (s: unknown, a: unknown) => unknown,
    arg: unknown,
    init?: (a: unknown) => unknown,
  ) {
    const [state, set] = useState(init ? () => init(arg) : arg);
    return [
      state,
      (action: unknown) => (set as (f: unknown) => void)((s: unknown) => reducer(s, action)),
    ];
  },
  useEffect(effect: () => void | (() => void), deps?: unknown[]) {
    const s = slot();
    if (!changed(s.deps, deps)) return;
    s.deps = deps;
    effects.push(() => {
      s.clean?.();
      s.clean = effect();
    });
  },
};

/** `read` renders again if anything changed and gives the latest result. */
export function render<T>(body: () => T) {
  slots = [];
  dirty = true;
  let result: T;
  /** `again`: something outside the hook changed. */
  const read = (again = false) => {
    dirty ||= again;
    while (dirty) {
      dirty = false;
      at = 0;
      effects = [];
      result = body();
      effects.forEach((run) => run());
    }
    return result;
  };
  read();
  return read;
}
