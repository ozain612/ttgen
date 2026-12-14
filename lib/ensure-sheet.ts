/**
 * First sign-in must create exactly one sheet; later sign-ins reuse it.
 * Kept tiny and dependency-free so it can be tested without Google/NextAuth.
 */
export async function ensureSheet(
  find: () => Promise<string | null>,
  create: () => Promise<string>
): Promise<string> {
  const existing = await find();
  return existing ?? create();
}
