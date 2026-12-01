const memberSinceFormatter = new Intl.DateTimeFormat("es-MX", {
  month: "long",
  year: "numeric",
});

export function formatMemberSince(isoDate: string): string {
  return memberSinceFormatter.format(new Date(isoDate));
}

export function formatReceivedHelpfulVotes(helpfulCount: number): string {
  return helpfulCount === 1 ? '1 voto "útil"' : `${helpfulCount} votos "útil"`;
}
