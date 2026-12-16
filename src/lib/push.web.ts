/** En la web no hay avisos push. */
export async function registerForPush(): Promise<void> {}

export function listenForPushOpen(_open: (href: string) => void): () => void {
  return () => {};
}
