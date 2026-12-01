/** Consistent page header: the page's only h1 plus a one-line description. */
export function PageHeader({ title, desc }: { title: string; desc: string }) {
  return (
    <div>
      <h1 className="text-h1 font-bold">{title}</h1>
      <p className="mt-1 text-ink-secondary">{desc}</p>
    </div>
  );
}
