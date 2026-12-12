import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { motion } from "framer-motion";

import {
    UserRound,
    AtSign,
    Mail,
    UserPlus,
    AlertCircle,
    ArrowRight,
    GraduationCap
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/route.constants";

import {
    DEPARTMENTS,
    GRADUATION_YEARS,
    REGISTER_DEFAULT_VALUES
} from "../../constants/auth.constants";

import {
    EMAIL_PATTERN,
    USERNAME_PATTERN,
    validatePassword,
    getRedirectPath
} from "../../utils/authValidation";

import { getErrorMessage } from "../../utils/apiError";
import { cn } from "../../utils/cn";

import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import PasswordInput from "../../components/auth/PasswordInput";
import PasswordStrength from "../../components/auth/PasswordStrength";

const selectClassName =
    "w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50";

export default function RegisterPage() {
    const {
        register: registerAccount,
        isSubmitting
    } = useAuth();

    const navigate = useNavigate();
    const location = useLocation();

    const {
        register,
        handleSubmit,
        control,
        getValues,
        setError,
        clearErrors,
        formState: { errors }
    } = useForm({
        defaultValues: REGISTER_DEFAULT_VALUES,
        mode: "onTouched"
    });

    const password = useWatch({
        control,
        name: "password"
    });

    const department = useWatch({
        control,
        name: "department"
    });

    // ---------------- REGISTER ACCOUNT ----------------

    const onSubmit = async (data) => {
        clearErrors("root");

        try {
            const payload = {
                name: data.name.trim(),
                username: data.username.trim().toLowerCase(),
                email: data.email.trim().toLowerCase(),
                department: data.department === "Other"
                    ? data.customDepartment.trim()
                    : data.department,
                graduationYear: Number(data.graduationYear),
                password: data.password
            };

            await registerAccount(payload);

            toast.success("Welcome to CampusBridge!");

            const destination = getRedirectPath(
                location.state?.from,
                ROUTES.HOME
            );

            navigate(destination, { replace: true });

        } catch (error) {
            setError("root.server", {
                message: getErrorMessage(
                    error,
                    "Unable to create your account"
                )
            });
        }
    };

    return (
        <motion.section
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="rounded-3xl border border-border bg-surface p-5 shadow-xl shadow-indigo-950/5 sm:p-8 w-full max-w-xl"
        >
            <div className="mb-8">
                <div className="mb-5 inline-flex rounded-2xl bg-linear-to-br from-emerald-600 to-teal-600 p-4 text-white shadow-lg">
                    <UserPlus size={30} />
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                    Create your account
                </h1>

                <p className="mt-3 text-sm leading-relaxed text-secondary">
                    Join your student community and start building
                    meaningful connections.
                </p>
            </div>

            {errors.root?.server && (
                <div
                    role="alert"
                    className="mb-5 flex items-start gap-3 rounded-xl border border-danger/20 bg-danger-soft p-4 text-sm text-danger"
                >
                    <AlertCircle size={20} className="shrink-0" />
                    {errors.root.server.message}
                </div>
            )}

            <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-5"
                noValidate
            >
                {/* PERSONAL INFORMATION */}

                <div className="grid gap-5 sm:grid-cols-2">
                    <Input
                        label="Full Name"
                        icon={UserRound}
                        placeholder="Your full name"
                        autoComplete="name"
                        disabled={isSubmitting}
                        error={errors.name?.message}
                        {...register("name", {
                            required: "Full name is required",
                            validate: (value) =>
                                value.trim().length >= 2 ||
                                "Enter a valid full name",
                            maxLength: {
                                value: 100,
                                message: "Name is too long"
                            }
                        })}
                    />

                    <Input
                        label="Username"
                        icon={AtSign}
                        placeholder="your_username"
                        autoComplete="username"
                        disabled={isSubmitting}
                        error={errors.username?.message}
                        {...register("username", {
                            required: "Username is required",
                            setValueAs: (value) =>
                                value.trim().toLowerCase(),
                            minLength: {
                                value: 3,
                                message: "Minimum 3 characters"
                            },
                            maxLength: {
                                value: 30,
                                message: "Maximum 30 characters"
                            },
                            pattern: {
                                value: USERNAME_PATTERN,
                                message: "Use letters, numbers and underscores"
                            }
                        })}
                    />
                </div>

                <Input
                    label="Email Address"
                    type="email"
                    icon={Mail}
                    placeholder="Enter your email address"
                    autoComplete="email"
                    disabled={isSubmitting}
                    error={errors.email?.message}
                    {...register("email", {
                        required: "Email is required",
                        setValueAs: (value) =>
                            value.trim().toLowerCase(),
                        pattern: {
                            value: EMAIL_PATTERN,
                            message: "Enter a valid email address"
                        }
                    })}
                />

                {/* ACADEMIC INFORMATION */}

                <div className="flex items-center gap-2 border-t border-border pt-5">
                    <GraduationCap
                        size={21}
                        className="text-primary-text"
                    />

                    <h2 className="text-sm font-bold">
                        Academic Information
                    </h2>
                </div>

                <div className="grid gap-5 sm:grid-cols-[1.6fr_1fr]">
                    <div>
                        <label
                            htmlFor="department"
                            className="mb-2 block text-sm font-medium"
                        >
                            Department
                        </label>

                        <select
                            id="department"
                            disabled={isSubmitting}
                            aria-invalid={Boolean(errors.department)}
                            aria-describedby={
                                errors.department
                                    ? "department-error"
                                    : undefined
                            }
                            className={cn(
                                selectClassName,
                                errors.department && "border-danger"
                            )}
                            {...register("department", {
                                required: "Select your department"
                            })}
                        >
                            <option value="">
                                Select department
                            </option>

                            {DEPARTMENTS.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>

                        {errors.department && (
                            <p
                                id="department-error"
                                className="mt-1.5 text-xs text-danger"
                            >
                                {errors.department.message}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="graduationYear"
                            className="mb-2 block text-sm font-medium"
                        >
                            Graduation Year
                        </label>

                        <select
                            id="graduationYear"
                            disabled={isSubmitting}
                            aria-invalid={Boolean(errors.graduationYear)}
                            aria-describedby={
                                errors.graduationYear
                                    ? "graduation-year-error"
                                    : undefined
                            }
                            className={cn(
                                selectClassName,
                                errors.graduationYear && "border-danger"
                            )}
                            {...register("graduationYear", {
                                required: "Select graduation year",
                                validate: (value) =>
                                    GRADUATION_YEARS.includes(Number(value)) ||
                                    "Invalid graduation year"
                            })}
                        >
                            <option value="">
                                Select year
                            </option>

                            {GRADUATION_YEARS.map((year) => (
                                <option key={year} value={year}>
                                    {year}
                                </option>
                            ))}
                        </select>

                        {errors.graduationYear && (
                            <p
                                id="graduation-year-error"
                                className="mt-1.5 text-xs text-danger"
                            >
                                {errors.graduationYear.message}
                            </p>
                        )}
                    </div>
                </div>

                {department === "Other" && (
                    <Input
                        label="Enter Your Department"
                        placeholder="Your department name"
                        disabled={isSubmitting}
                        error={errors.customDepartment?.message}
                        {...register("customDepartment", {
                            shouldUnregister: true,
                            required: "Department is required",
                            validate: (value) =>
                                Boolean(value.trim()) ||
                                "Department is required",
                            maxLength: {
                                value: 100,
                                message: "Department name is too long"
                            }
                        })}
                    />
                )}

                {/* PASSWORD INFORMATION */}

                <div className="border-t border-border pt-5">
                    <PasswordInput
                        label="Password"
                        placeholder="Create a strong password"
                        autoComplete="new-password"
                        disabled={isSubmitting}
                        error={errors.password?.message}
                        {...register("password", {
                            required: "Password is required",
                            validate: validatePassword,
                            deps: ["confirmPassword"]
                        })}
                    />

                    <PasswordStrength password={password} />
                </div>

                <PasswordInput
                    label="Confirm Password"
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    disabled={isSubmitting}
                    error={errors.confirmPassword?.message}
                    {...register("confirmPassword", {
                        required: "Confirm your password",
                        validate: (value) =>
                            value === getValues("password") ||
                            "Passwords do not match"
                    })}
                />

                <Button
                    type="submit"
                    fullWidth
                    size="lg"
                    loading={isSubmitting}
                    rightIcon={ArrowRight}
                >
                    Create Account
                </Button>

                <p className="text-center text-xs leading-relaxed text-muted">
                    Create your student profile to access interview
                    experiences, community discussions and AI tools.
                </p>
            </form>

            <div className="mt-7 border-t border-border pt-6 text-center text-sm text-secondary">
                Already have an account?{" "}

                <Link
                    to={ROUTES.LOGIN}
                    state={location.state}
                    className="font-semibold text-primary-text hover:underline"
                >
                    Sign In
                </Link>
            </div>
        </motion.section>
    );
}