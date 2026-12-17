/** What to write here, with an example. */
export default function EmptyHint({ children, example, className = "" }) {
  return (
    <p className={`rounded-[10px] border border-dashed border-line-2 px-3 py-2.5 text-[13px] text-ink-3 ${className}`}>
      {children}
      {example && <> For example: <span className="text-ink-2">{example}</span></>}
    </p>
  );
}
