import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import {
    UserRound,
    LogIn,
    AlertCircle,
    ShieldCheck
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/route.constants";
import { LOGIN_DEFAULT_VALUES } from "../../constants/auth.constants";
import { getErrorMessage } from "../../utils/apiError";
import { getRedirectPath } from "../../utils/authValidation";

import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import PasswordInput from "../../components/auth/PasswordInput";

export default function LoginPage() {
    const { login, isSubmitting } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const {
        register,
        handleSubmit,
        setError,
        clearErrors,
        formState: { errors }
    } = useForm({
        defaultValues: LOGIN_DEFAULT_VALUES,
        mode: "onTouched"
    });

    // ---------------- LOGIN ----------------

    const onSubmit = async (data) => {
        clearErrors("root");

        try {
            await login({
                identifier: data.identifier.trim().toLowerCase(),
                password: data.password
            });

            toast.success("Welcome back!");

            const destination = getRedirectPath(
                location.state?.from,
                ROUTES.HOME
            );

            navigate(destination, { replace: true });

        } catch (error) {
            setError("root.server", {
                message: getErrorMessage(error, "Unable to sign in")
            });
        }
    };

    return (
        <motion.section
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="rounded-3xl border border-border bg-surface p-5 shadow-xl shadow-indigo-950/5 sm:p-8 w-full max-w-md"
        >
            <div className="mb-8">
                <div className="mb-5 inline-flex rounded-2xl bg-linear-to-br from-indigo-600 to-violet-600 p-4 text-white shadow-lg">
                    <LogIn size={30} />
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                    Welcome back!
                </h1>

                <p className="mt-3 text-sm leading-relaxed text-secondary">
                    Sign in to continue your CampusBridge journey.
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
                <Input
                    label="Email or Username"
                    icon={UserRound}
                    placeholder="Enter your email or username"
                    autoComplete="username"
                    error={errors.identifier?.message}
                    disabled={isSubmitting}
                    {...register("identifier", {
                        required: "Email or username is required",
                        validate: (value) =>
                            Boolean(value.trim()) ||
                            "Email or username is required"
                    })}
                />

                <PasswordInput
                    label="Password"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    error={errors.password?.message}
                    disabled={isSubmitting}
                    {...register("password", {
                        required: "Password is required"
                    })}
                />

                <Button
                    type="submit"
                    fullWidth
                    size="lg"
                    loading={isSubmitting}
                    rightIcon={LogIn}
                >
                    Sign In
                </Button>
            </form>

            <div className="my-7 flex items-center gap-4">
                <div className="h-px flex-1 bg-border" />

                <span className="text-xs text-muted">
                    New to CampusBridge?
                </span>

                <div className="h-px flex-1 bg-border" />
            </div>

            <Link
                to={ROUTES.REGISTER}
                state={location.state}
                className="flex w-full items-center justify-center rounded-xl border border-border px-5 py-3.5 text-sm font-semibold transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary-text"
            >
                Create an Account
            </Link>

            <div className="mt-8 flex items-center justify-center gap-2 text-xs text-muted">
                <ShieldCheck size={17} className="text-success" />
                Protected account authentication
            </div>
        </motion.section>
    );
}