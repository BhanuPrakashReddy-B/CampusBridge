import { CheckCircle2, Circle } from "lucide-react";
import { getPasswordStrength } from "../../utils/authValidation";
import { cn } from "../../utils/cn";

export default function PasswordStrength({ password = "" }) {
    const strength = getPasswordStrength(password);

    const requirements = [
        {
            label: "At least 8 characters",
            valid: password.length >= 8
        },
        {
            label: "Uppercase and lowercase letters",
            valid: /[a-z]/.test(password) && /[A-Z]/.test(password)
        },
        {
            label: "At least one number",
            valid: /\d/.test(password)
        },
        {
            label: "At least one special character",
            valid: /[^a-zA-Z0-9]/.test(password)
        }
    ];

    if (!password) return null;

    return (
        <div className="mt-3 space-y-3">
            <div className="flex items-center justify-between text-xs">
                <span className="text-muted">
                    Password strength
                </span>

                <span className="font-semibold text-foreground">
                    {strength.label}
                </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((level) => (
                    <div
                        key={level}
                        className={cn(
                            "h-1.5 rounded-full transition-colors duration-300",
                            level <= strength.score
                                ? strength.color
                                : "bg-surface-secondary"
                        )}
                    />
                ))}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
                {requirements.map((requirement) => {
                    const Icon = requirement.valid
                        ? CheckCircle2
                        : Circle;

                    return (
                        <div
                            key={requirement.label}
                            className={cn(
                                "flex items-center gap-2 text-xs",
                                requirement.valid
                                    ? "text-success"
                                    : "text-muted"
                            )}
                        >
                            <Icon size={14} className="shrink-0" />
                            {requirement.label}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}