/** A single line of text that wraps and grows instead of cutting off. Enter leaves the field. */
export default function LineField({ label, value, onChange, placeholder, className = "" }) {
  return (
    <textarea
      rows={1}
      aria-label={label}
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      className={`min-w-0 resize-none rounded-[10px] border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 [field-sizing:content] focus:border-accent focus:outline-none ${className}`}
    />
  );
}
