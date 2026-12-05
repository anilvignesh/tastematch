/** People on their own phone, online, who have added nothing to the cart this round. Not me, not demo friends. */
export function stillPicking<M extends { id: string; online: boolean; friendOf?: string }>(members: M[], cart: { by: string[] }[], me: string | null): M[] {
  const added = new Set(cart.flatMap((l) => l.by));
  return members.filter((m) => m.id !== me && !m.friendOf && m.online && !added.has(m.id));
}
