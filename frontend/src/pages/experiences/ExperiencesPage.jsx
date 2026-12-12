import { BriefcaseBusiness as BannerIcon, Plus as AddIcon, FolderOpen as FolderIcon } from "lucide-react";
import PageBanner from "../../components/common/PageBanner";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useExperienceList, useDeleteExperience } from "../../hooks/useExperiences";
import ExperienceFilters from "../../components/experiences/ExperienceFilters";
import ExperienceCard from "../../components/experiences/ExperienceCard";
import ExperienceSkeleton from "../../components/experiences/ExperienceSkeleton";
import ErrorState from "../../components/common/ErrorState";
import Button from "../../components/ui/Button";
import { ROUTES } from "../../constants/route.constants";
import { getErrorMessage } from "../../utils/apiError";
export default function ExperiencesPage({ mine = false }) {
    const [filters,setFilters] = useState({});
    const [page,setPage] = useState(1);
    const [confirmId,setConfirmId] = useState(null);
    const query = useExperienceList(filters,page,mine);
    const deletion = useDeleteExperience();
    const remove = async id => {
        try { await deletion.mutateAsync(id); setConfirmId(null); if (query.data?.experiences.length === 1 && page > 1) setPage(p => p-1); } catch { /* Mutation displays error. */ }
    };
    return <section className="feature-page feature-career mx-auto max-w-5xl space-y-5">
        <PageBanner theme="career" icon={BannerIcon} title={mine ? "My Experiences" : "Interview Experiences"} description="Explore real interview journeys and share your own."><Link className="feature-banner-link" to={mine ? ROUTES.EXPERIENCES : ROUTES.MY_EXPERIENCES}><FolderIcon size={17} />{mine ? "Explore" : "My Experiences"}</Link><Link className="feature-banner-primary" to={ROUTES.CREATE_EXPERIENCE}><AddIcon size={18} />Share experience</Link></PageBanner>
        {!mine && <ExperienceFilters onApply={values => { setFilters(values); setPage(1); }} />}
        {query.isPending ? <ExperienceSkeleton /> : query.isError ? <ErrorState message={getErrorMessage(query.error)} onRetry={query.refetch} /> : <div className="space-y-4">
            {query.data.experiences.length === 0 && <p className="rounded-xl border border-border p-6 text-center text-secondary">No experiences found.</p>}
            {query.data.experiences.map(item => <div key={item._id} className="min-w-0 space-y-2"><ExperienceCard experience={item} />{mine && <div className="feature-toolbar flex flex-wrap items-center justify-end gap-2">
                <Link className="rounded-xl border border-border px-3 py-2 text-sm" to={`/experiences/${item._id}/edit`}>Edit</Link>
                {confirmId === item._id ? <><span className="text-sm">Delete permanently?</span><Button size="sm" variant="danger" loading={deletion.isPending} onClick={() => remove(item._id)}>Confirm</Button><Button size="sm" variant="outline" disabled={deletion.isPending} onClick={() => setConfirmId(null)}>Cancel</Button></> : <Button size="sm" variant="outline" disabled={deletion.isPending} onClick={() => setConfirmId(item._id)}>Delete</Button>}
            </div>}</div>)}
        </div>}
        <div className="feature-toolbar flex flex-wrap items-center justify-center gap-2"><Button variant="outline" size="sm" disabled={page === 1 || query.isFetching} onClick={() => setPage(p => p-1)}>Previous</Button><span className="text-sm">Page {page}</span><Button variant="outline" size="sm" disabled={!query.data?.hasMore || query.isFetching || page >= 1000} onClick={() => setPage(p => p+1)}>Next</Button></div>
    </section>;
}
