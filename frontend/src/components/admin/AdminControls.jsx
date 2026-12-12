import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "../ui/Button";
import Spinner from "../ui/Spinner";
import ErrorState from "../common/ErrorState";
import { getErrorMessage } from "../../utils/apiError";

export function AdminQuery({ query, children }) {
    if (query.isPending) return <div className="flex justify-center py-10"><Spinner /></div>;
    if (query.isError) return <ErrorState message={getErrorMessage(query.error)} onRetry={query.refetch} />;
    return children(query.data);
}

export function AdminSelect({ label, value, onChange, options }) {
    return <label className="min-w-0 space-y-1 text-sm"><span className="block font-medium">{label}</span><select className="w-full rounded-xl border border-border bg-surface p-2.5" value={value} onChange={e => onChange(e.target.value)}>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}

export function AdminPagination({ page, setPage, pagination }) {
    return <div className="flex items-center justify-between gap-2"><Button variant="outline" size="sm" leftIcon={ChevronLeft} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><span className="text-sm text-secondary">Page {page} of {Math.max(1, pagination.totalPages)}</span><Button variant="outline" size="sm" rightIcon={ChevronRight} disabled={!pagination.hasNextPage} onClick={() => setPage(page + 1)}>Next</Button></div>;
}
