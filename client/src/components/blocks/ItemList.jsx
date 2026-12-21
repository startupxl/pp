import Icon from "../Icon";
import NumberField from "./NumberField";
import EmptyHint from "./EmptyHint";

const input =
  "w-full min-w-0 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-tint)] focus:outline-none";

function blankFor(fields) {
  return Object.fromEntries(fields.map((f) => [f.key, f.type === "toggle" ? false : f.type === "number" ? 0 : f.type === "select" ? f.options?.[0]?.value ?? "" : ""]));
}

function Field({ field, value, onChange, itemName }) {
  const label = `${field.label}${itemName ? `, ${itemName}` : ""}`;
  if (field.type === "toggle") {
    return (
      <button
        type="button"
        aria-pressed={Boolean(value)}
        onClick={() => onChange(!value)}
        className={`rounded-full border px-2.5 py-1 text-xs font-medium ${value ? "border-accent bg-accent-tint text-accent" : "border-line-2 text-ink-2 hover:border-ink-3"}`}
      >
        <span className="sr-only">{label}: </span>
        {field.label}
      </button>
    );
  }
  if (field.type === "number") return <NumberField label={label} value={value} onChange={onChange} prefix={field.prefix} suffix={field.suffix} />;
  if (field.type === "select") {
    // Show what's stored, even a value outside the options; a blank shows "Choose", not the first option.
    const stored = String(value ?? "");
    const known = field.options.some((o) => String(o.value) === stored);
    return (
      <select aria-label={label} value={stored} onChange={(e) => onChange(e.target.value)} className={input}>
        {!stored && !known && <option value="">Choose</option>}
        {field.options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
        {stored && !known && <option value={stored}>{stored}</option>}
      </select>
    );
  }
  if (field.type === "textarea") {
    return <textarea aria-label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} rows={2} className={`${input} resize-y`} />;
  }
  return <input aria-label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} className={input} />;
}

/**
 * An editable list. Items are addressed by position, never by id, so old
 * documents with missing or repeated ids still edit the right row. New items
 * get an id only when the list's items already have ids. Pass itemLabel to
 * name rows by position when their text can repeat, and blank to set a new
 * row's starting values.
 */
export default function ItemList({ label, items, onChange, fields, addLabel = "Add", empty, emptyExample, idPrefix = "i", nameKey, itemLabel, blank, renderItem, className = "" }) {
  const list = Array.isArray(items) ? items : [];
  const setAt = (index, patch) => onChange(list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const removeAt = (index) => onChange(list.filter((_, i) => i !== index));
  const add = () => {
    const withIds = list.some((item) => item && "id" in item);
    const row = { ...blankFor(fields), ...blank };
    onChange([...list, withIds ? { id: `${idPrefix}${Date.now()}`, ...row } : row]);
  };
  return (
    <div className={className}>
      {list.length === 0 && empty && <EmptyHint example={emptyExample} className="mb-2">{empty}</EmptyHint>}
      <ul aria-label={label} className="flex flex-col gap-2">
        {list.map((item, index) => {
          // With itemLabel, rows are named by position ("log entry 2"), so rows that share a name stay distinct.
          const name = itemLabel ? `${itemLabel} ${index + 1}` : nameKey ? item?.[nameKey] : undefined;
          return (
            <li key={index} className="flex items-start gap-2 rounded-[12px] border border-line bg-bg p-2.5">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                {renderItem
                  ? renderItem(item, index, (patch) => setAt(index, patch))
                  : fields.map((f) => (
                      <div key={f.key} className={f.type === "toggle" ? "" : f.width || "min-w-0 flex-1 basis-40"}>
                        <Field field={f} value={item?.[f.key]} itemName={name} onChange={(v) => setAt(index, { [f.key]: v })} />
                      </div>
                    ))}
              </div>
              <button
                type="button"
                aria-label={`Remove ${name || `item ${index + 1}`}`}
                onClick={() => removeAt(index)}
                className="grid h-7 w-7 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag"
              >
                <Icon name="close" className="text-[17px]" />
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={add} className="mt-2 inline-flex items-center gap-1.5 rounded-[10px] px-2 py-1.5 text-sm font-semibold text-accent hover:bg-accent-tint">
        <Icon name="add" className="text-[18px]" />
        {addLabel}
      </button>
    </div>
  );
}
