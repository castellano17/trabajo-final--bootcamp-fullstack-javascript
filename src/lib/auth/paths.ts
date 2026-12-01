export function signInPath(nextPath: string): string {
  return `/iniciar-sesion?next=${encodeURIComponent(nextPath)}`;
}
