export const MEMBER_COLORS = [
  "#e8590c",
  "#2f9e44",
  "#1971c2",
  "#9c36b5",
  "#c2255c",
  "#0c8599",
  "#e8b100",
  "#5f3dc4",
];

export function nextColor(taken: string[]): string {
  return (
    MEMBER_COLORS.find((color) => !taken.includes(color)) ??
    MEMBER_COLORS[taken.length % MEMBER_COLORS.length]
  );
}
