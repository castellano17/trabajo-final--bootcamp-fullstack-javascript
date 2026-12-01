export const siteNavigation = [
  { href: "/", label: "Inicio" },
  { href: "/lugares", label: "Taquerías" },
];

export const moderationPath = "/moderacion";

export const hiddenReviewsPath = `${moderationPath}?vista=ocultas`;

export const moderationNavigationItem = {
  href: moderationPath,
  label: "Moderación",
};

export function moderationLinkLabel(unreadCount: number): string {
  return unreadCount > 0
    ? `${moderationNavigationItem.label} (${unreadCount})`
    : moderationNavigationItem.label;
}
