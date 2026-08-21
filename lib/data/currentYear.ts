/** Always compute fresh rather than freezing at module load — this process may live for days. */
export function getCurrentYear(): number {
  return new Date().getUTCFullYear();
}
