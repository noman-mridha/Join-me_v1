/** Errors raised by our own database functions are already plain sentences (code P0001). */
export function friendly(error: { code?: string; message: string }, fallback: string): string {
  return error.code === "P0001" ? error.message : fallback;
}
