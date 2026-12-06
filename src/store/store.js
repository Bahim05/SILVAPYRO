// createStore: single state { sim, ui }, getState, dispatch, subscribe(selector, cb).
// Subscribers name the slice they care about; the callback only runs when that slice
// changes (by the given equality), so panels and 3D parts redraw only what they own.

/**
 * @param {(state: object, action: object) => object} reducer
 * @param {object} initialState
 */
export function createStore(reducer, initialState) {
  let state = initialState;
  const subs = new Set();

  function getState() {
    return state;
  }

  function dispatch(action) {
    const next = reducer(state, action);
    if (next === state) return;
    state = next;
    for (const s of subs) {
      const value = s.selector(state);
      if (!s.equal(value, s.last)) {
        const prev = s.last;
        s.last = value;
        s.cb(value, prev);
      }
    }
  }

  /**
   * Calls cb(value, prev) now and whenever selector(state) changes.
   * @returns {() => void} unsubscribe
   */
  function subscribe(selector, cb, equal = Object.is) {
    const s = { selector, cb, equal, last: selector(state) };
    subs.add(s);
    cb(s.last, undefined);
    return () => subs.delete(s);
  }

  return { getState, dispatch, subscribe };
}

/** Shallow equality for selectors that return small plain objects. */
export function shallowEqual(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => Object.is(a[k], b[k]));
}
