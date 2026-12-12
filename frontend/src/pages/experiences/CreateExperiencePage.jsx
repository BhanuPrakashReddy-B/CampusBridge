import { ArrowLeft, FilePenLine } from "lucide-react";
import PageBanner from "../../components/common/PageBanner";
import { useNavigate, Link } from "react-router-dom";
import ExperienceForm from "../../components/experiences/ExperienceForm";
import { useCreateExperience } from "../../hooks/useExperiences";
import { getErrorMessage } from "../../utils/apiError";
import { ROUTES } from "../../constants/route.constants";
export default function CreateExperiencePage() {
    const navigate = useNavigate();
    const mutation = useCreateExperience();
    const save = async payload => { try { await mutation.mutateAsync(payload); navigate(ROUTES.MY_EXPERIENCES); } catch { /* Form displays error. */ } };
    return <section className="feature-page feature-career-form mx-auto max-w-4xl space-y-5"><Link to={ROUTES.EXPERIENCES} className="feature-back"><ArrowLeft size={17} />Back to experiences</Link><PageBanner theme="career" icon={FilePenLine} title="Share interview experience" description="Complete the fields below and review your content before saving." /><ExperienceForm onSave={save} saving={mutation.isPending} error={mutation.isError ? getErrorMessage(mutation.error) : null} /></section>;
}
