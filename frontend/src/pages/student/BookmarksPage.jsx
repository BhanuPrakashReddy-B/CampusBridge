import PageBanner from "../../components/common/PageBanner";
import { Bookmark as BannerIcon } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bookmark } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { getBookmarks } from "../../services/experience.service";
import { normalizeExperience } from "../../utils/experienceUtils";
import ExperienceCard from "../../components/experiences/ExperienceCard";
import Button from "../../components/ui/Button";
import Spinner from "../../components/ui/Spinner";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";

export default function BookmarksPage() {
    const { user } = useAuth();
    const [page, setPage] = useState(1);
    const query = useQuery({ queryKey: ["experiences", "bookmarks", user?._id, page], enabled: Boolean(user?._id), queryFn: () => getBookmarks({ page, limit: 10 }) });
    const data = query.data;
    return (
        <section className="feature-page feature-bookmark mx-auto max-w-3xl space-y-5">
            <PageBanner title="Bookmarks" description="Your saved interview experiences, ready to revisit." theme="bookmark" icon={BannerIcon}><Link to="/experiences" className="feature-banner-link">Explore experiences</Link></PageBanner>
            {query.isPending ? <div className="flex justify-center py-12"><Spinner /></div> : query.isError ? <ErrorState onRetry={query.refetch} /> : <>
                {data.experiences.length === 0 ? <><EmptyState icon={Bookmark} title="No saved experiences on this page" description="Bookmark interview experiences to revisit them later." /><Link className="block text-center font-medium text-primary-text hover:underline" to="/experiences">Explore experiences</Link></> : <div className="space-y-4">{data.experiences.map(experience => <ExperienceCard key={experience._id} experience={{ ...normalizeExperience(experience, user._id), isBookmarked: true }} />)}</div>}
                <div className="flex items-center justify-between gap-2"><Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(old => old - 1)}>Previous</Button><span className="text-sm text-secondary">Page {page}</span><Button size="sm" variant="outline" disabled={!data.pagination.hasNextPage} onClick={() => setPage(old => old + 1)}>Next</Button></div>
            </>}
        </section>
    );
}
