/** Model the v13 Users.activeGM getter for collection and array fixtures. */
export function mockUsers(users) {
  return Object.defineProperty(users, "activeGM", {
    configurable: true,
    get() {
      const active = [...this.values()].filter(user => user.active && user.isGM);
      active.sort((a, b) => (b.role ?? 4) - (a.role ?? 4) || a.id.localeCompare(b.id));
      return active[0] ?? null;
    },
  });
}
