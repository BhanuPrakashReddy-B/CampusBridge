import { ArrowLeft, FilePenLine } from "lucide-react";
import PageBanner from "../../components/common/PageBanner";
import { useNavigate, Link } from "react-router-dom";
import QuestionForm from "../../components/questions/QuestionForm";
import { useCreateQuestion } from "../../hooks/useQuestions";
import { getErrorMessage } from "../../utils/apiError";
import { ROUTES } from "../../constants/route.constants";
export default function CreateQuestionPage() {
    const navigate = useNavigate();
    const mutation = useCreateQuestion();
    const save = async payload => { try { await mutation.mutateAsync(payload); navigate(ROUTES.MY_QUESTIONS); } catch { /* Form displays error. */ } };
    return <section className="feature-page feature-community-form mx-auto max-w-4xl space-y-5"><Link to={ROUTES.QUESTIONS} className="feature-back"><ArrowLeft size={17} />Back to questions</Link><PageBanner theme="community" icon={FilePenLine} title="Ask a question" description="Complete the fields below and review your content before saving." /><QuestionForm onSave={save} saving={mutation.isPending} error={mutation.isError ? getErrorMessage(mutation.error) : null} /></section>;
}
