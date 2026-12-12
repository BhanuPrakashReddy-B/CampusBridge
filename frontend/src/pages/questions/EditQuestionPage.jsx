import { ArrowLeft, FilePenLine } from "lucide-react";
import PageBanner from "../../components/common/PageBanner";
import { useNavigate, useParams, Link } from "react-router-dom";
import QuestionForm from "../../components/questions/QuestionForm";
import { useQuestion, useUpdateQuestion } from "../../hooks/useQuestions";
import { useAuth } from "../../hooks/useAuth";
import ErrorState from "../../components/common/ErrorState";
import Spinner from "../../components/ui/Spinner";
import { getErrorMessage } from "../../utils/apiError";
import { ROUTES } from "../../constants/route.constants";
export default function EditQuestionPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const query = useQuestion(id);
    const mutation = useUpdateQuestion();
    const save = async payload => { try { await mutation.mutateAsync({ id, payload }); navigate(ROUTES.MY_QUESTIONS); } catch { /* Form displays error. */ } };
    if (query.isPending) return <Spinner />;
    if (query.isError) return <ErrorState message={getErrorMessage(query.error)} onRetry={query.refetch} />;
    if (String(query.data.author?._id ?? query.data.author) !== String(user?._id ?? user?.id)) return <ErrorState message="You can only edit your own questions." />;
    return <section className="feature-page feature-community-form mx-auto max-w-4xl space-y-5"><Link to={ROUTES.MY_QUESTIONS} className="feature-back"><ArrowLeft size={17} />Back to my questions</Link><PageBanner theme="community" icon={FilePenLine} title="Edit question" description="Complete the fields below and review your content before saving." /><QuestionForm key={id} question={query.data} onSave={save} saving={mutation.isPending} error={mutation.isError ? getErrorMessage(mutation.error) : null} /></section>;
}
