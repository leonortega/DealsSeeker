/**
 * Favorites is a panel destination: the footer opens its rising panel beside
 * the navigator (see TabsLayout), and FavoritesScreen owns that single panel.
 * This route renders nothing so a mounted tab scene can never mount a second
 * panel behind the open one.
 */
export default function FavoritesRoute() {
  return null;
}
