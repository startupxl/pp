import Icon from "../Icon";

/** The small cross that removes a row. The label says which one. */
export default function RemoveButton({ label, onClick, className = "" }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className={`grid h-8 w-8 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag ${className}`}>
      <Icon name="close" className="text-[17px]" />
    </button>
  );
}
