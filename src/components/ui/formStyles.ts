/** Shared floating-label field styles for the contact and checkout forms. */
export const field =
  "peer w-full border-0 border-b-2 border-white/20 bg-ink-2 px-4 pb-3 pt-7 text-lg text-white placeholder-transparent outline-none transition-colors focus:border-volt";

export const label =
  "pointer-events-none absolute left-4 top-2 font-display text-sm font-semibold tracking-[0.15em] text-mist transition-all peer-placeholder-shown:top-6 peer-placeholder-shown:text-lg peer-focus:top-2 peer-focus:text-sm peer-focus:text-volt";

/** Drops a field's validation error as soon as the user edits it (incl. browser autofill). */
export function clearErrorOnInput<K extends string>(
  setErrors: (fn: (prev: Partial<Record<K, string>>) => Partial<Record<K, string>>) => void,
) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    const name = (e.target as HTMLInputElement).name as K;
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };
}
