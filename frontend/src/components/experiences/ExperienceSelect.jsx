import { useId } from "react";
export default function ExperienceSelect({ label, options, error, ref, ...props }) {
    const id = useId();
    return <div className="feature-subpanel min-w-0 space-y-2">
        <label htmlFor={id} className="block text-sm font-medium">{label}</label>
        <select id={id} ref={ref} {...props} aria-invalid={Boolean(error)} className="min-h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm">
            {Object.entries(options).map(([value, item]) => <option key={value} value={value}>{typeof item === "string" ? item : item.label}</option>)}
        </select>
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>;
}
