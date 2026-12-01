// Re-mounts on every navigation, replaying the pane-enter animation on the
// main content only; sidebar and top bar live in the (persistent) layout.
export default function DashboardTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="kmq-pane-enter">{children}</div>;
}
