import { ArrowUp, ArrowDown } from "lucide-react";
import Button from "../ui/Button";
export default function VoteControls({ score = 0, userVote = 0, disabled, onVote }) {
    return <div className="feature-subpanel flex shrink-0 flex-wrap items-center gap-1" aria-label="Voting">
        <Button size="icon" variant={userVote === 1 ? "primary" : "outline"} aria-label="Upvote" aria-pressed={userVote === 1} disabled={disabled} onClick={() => onVote(userVote === 1 ? 0 : 1)}><ArrowUp size={18}/></Button>
        <span className="min-w-8 text-center font-bold tabular-nums" aria-live="polite">{score}</span>
        <Button size="icon" variant={userVote === -1 ? "primary" : "outline"} aria-label="Downvote" aria-pressed={userVote === -1} disabled={disabled} onClick={() => onVote(userVote === -1 ? 0 : -1)}><ArrowDown size={18}/></Button>
    </div>;
}
