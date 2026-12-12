import Card from "../ui/Card";
import Skeleton from "../ui/Skeleton";
export default function QuestionSkeleton() {
    return <Card className="feature-subpanel space-y-4 p-5"><Skeleton className="h-9 w-32" /><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></Card>;
}
