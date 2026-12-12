import Card from "../ui/Card";
export default function InterviewTimeline({ rounds = [] }) {
    if (!rounds.length) return null;
    return <Card className="feature-panel space-y-5 p-4 sm:p-6"><h2 className="feature-section-heading">Interview rounds</h2>{rounds.map((round, index) => <div key={round._id ?? index} className="min-w-0 feature-timeline border-l-4 pl-4"><h3 className="font-bold break-words">Round {index + 1}: {round.roundName}</h3>{round.duration && <p className="text-xs text-muted">{round.duration}</p>}<p className="mt-2 whitespace-pre-wrap break-words text-sm">{round.description}</p>{round.questions?.length > 0 && <><h4 className="mt-3 text-sm font-semibold">Questions asked</h4><ul className="list-disc space-y-1 pl-5 text-sm">{round.questions.map((question, i) => <li key={i} className="break-words">{question}</li>)}</ul></>}</div>)}</Card>;
}
