import "server-only";

const administratorIds = () => new Set(
  (process.env.ADMIN_GITHUB_IDS ?? "246877188")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean),
);

export function eshteAdministrator(id: string | undefined | null) {
  return Boolean(id && administratorIds().has(id));
}
