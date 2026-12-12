import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";

import { ROUTES } from "../constants/route.constants";

import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";
import AdminRoute from "./AdminRoute";

import PublicLayout from "../components/layout/PublicLayout";
import AuthLayout from "../components/layout/AuthLayout";
import MainLayout from "../components/layout/MainLayout";
import AdminLayout from "../components/layout/AdminLayout";


// ---------------- PUBLIC PAGES ----------------

const LandingPage = lazy(() =>
    import("../pages/public/LandingPage")
);

const NotFoundPage = lazy(() =>
    import("../pages/public/NotFoundPage")
);

const ForbiddenPage = lazy(() =>
    import("../pages/public/ForbiddenPage")
);


// ---------------- AUTHENTICATION PAGES ----------------

const LoginPage = lazy(() =>
    import("../pages/auth/LoginPage")
);

const RegisterPage = lazy(() =>
    import("../pages/auth/RegisterPage")
);


// ---------------- STUDENT PAGES ----------------

const AboutPage = lazy(() => import("../pages/student/AboutPage"));

const HomePage = lazy(() =>
    import("../pages/student/HomePage")
);

const DiscoverStudentsPage = lazy(() =>
    import("../pages/student/DiscoverStudentsPage")
);

const StudentProfilePage = lazy(() =>
    import("../pages/student/StudentProfilePage")
);

const MyProfilePage = lazy(() =>
    import("../pages/student/MyProfilePage")
);

const EditProfilePage = lazy(() =>
    import("../pages/student/EditProfilePage")
);

const SettingsPage = lazy(() =>
    import("../pages/student/SettingsPage")
);

const NotificationsPage = lazy(() =>
    import("../pages/student/NotificationsPage")
);

const BookmarksPage = lazy(() =>
    import("../pages/student/BookmarksPage")
);


// ---------------- EXPERIENCE PAGES ----------------

const ExperiencesPage = lazy(() =>
    import("../pages/experiences/ExperiencesPage")
);

const ExperienceDetailsPage = lazy(() =>
    import("../pages/experiences/ExperienceDetailsPage")
);

const CreateExperiencePage = lazy(() =>
    import("../pages/experiences/CreateExperiencePage")
);

const EditExperiencePage = lazy(() =>
    import("../pages/experiences/EditExperiencePage")
);

const MyExperiencesPage = lazy(() =>
    import("../pages/experiences/MyExperiencesPage")
);


// ---------------- QUESTION PAGES ----------------

const QuestionsPage = lazy(() =>
    import("../pages/questions/QuestionsPage")
);

const QuestionDetailsPage = lazy(() =>
    import("../pages/questions/QuestionDetailsPage")
);

const CreateQuestionPage = lazy(() =>
    import("../pages/questions/CreateQuestionPage")
);

const EditQuestionPage = lazy(() =>
    import("../pages/questions/EditQuestionPage")
);

const MyQuestionsPage = lazy(() =>
    import("../pages/questions/MyQuestionsPage")
);


// ---------------- MESSAGING PAGES ----------------

const MessagesPage = lazy(() =>
    import("../pages/messages/MessagesPage")
);

const MessageRequestsPage = lazy(() =>
    import("../pages/messages/MessageRequestsPage")
);


// ---------------- AI PAGES ----------------

const ResumeAnalyzerPage = lazy(() =>
    import("../pages/ai/ResumeAnalyzerPage")
);

const AIAssistantPage = lazy(() =>
    import("../pages/ai/AIAssistantPage")
);


// ---------------- ADMIN PAGES ----------------

const AdminDashboardPage = lazy(() =>
    import("../pages/admin/AdminDashboardPage")
);

const AdminUsersPage = lazy(() =>
    import("../pages/admin/AdminUsersPage")
);

const AdminReportsPage = lazy(() =>
    import("../pages/admin/AdminReportsPage")
);

const AdminKnowledgePage = lazy(() =>
    import("../pages/admin/AdminKnowledgePage")
);


// ---------------- PAGE LOADING FALLBACK ----------------

function RouteLoader() {
    return (
        <div
            role="status"
            className="flex min-h-[50vh] flex-col items-center justify-center gap-4"
        >
            <div
                aria-hidden="true"
                className="h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary"
            />

            <p className="text-sm text-muted">
                Loading page...
            </p>
        </div>
    );
}


// ---------------- LAZY PAGE WRAPPER ----------------

function LazyPage({ component: Component }) {
    return (
        <Suspense fallback={<RouteLoader />}>
            <Component />
        </Suspense>
    );
}


// ---------------- APPLICATION ROUTER ----------------

export default function AppRoutes() {
    return (
        <Routes>

            {/* PUBLIC ROUTES */}

            <Route element={<PublicLayout />}>
                <Route
                    path={ROUTES.LANDING}
                    element={<LazyPage component={LandingPage} />}
                />
            </Route>


            {/* AUTHENTICATION ROUTES */}

            <Route element={<PublicRoute />}>
                <Route element={<AuthLayout />}>

                    <Route
                        path={ROUTES.LOGIN}
                        element={<LazyPage component={LoginPage} />}
                    />

                    <Route
                        path={ROUTES.REGISTER}
                        element={<LazyPage component={RegisterPage} />}
                    />

                </Route>
            </Route>


            {/* AUTHENTICATED ROUTES */}

            <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>

                    {/* STUDENT ROUTES */}

                    <Route path={ROUTES.ABOUT} element={<LazyPage component={AboutPage} />} />

                    <Route
                        path={ROUTES.HOME}
                        element={<LazyPage component={HomePage} />}
                    />

                    <Route
                        path={ROUTES.STUDENTS}
                        element={<LazyPage component={DiscoverStudentsPage} />}
                    />

                    <Route
                        path={ROUTES.STUDENT_PROFILE}
                        element={<LazyPage component={StudentProfilePage} />}
                    />

                    <Route
                        path={ROUTES.PROFILE}
                        element={<LazyPage component={MyProfilePage} />}
                    />

                    <Route
                        path={ROUTES.EDIT_PROFILE}
                        element={<LazyPage component={EditProfilePage} />}
                    />

                    <Route
                        path={ROUTES.SETTINGS}
                        element={<LazyPage component={SettingsPage} />}
                    />


                    {/* EXPERIENCE ROUTES */}

                    <Route
                        path={ROUTES.EXPERIENCES}
                        element={<LazyPage component={ExperiencesPage} />}
                    />

                    <Route
                        path={ROUTES.EXPERIENCE_DETAILS}
                        element={<LazyPage component={ExperienceDetailsPage} />}
                    />

                    <Route
                        path={ROUTES.CREATE_EXPERIENCE}
                        element={<LazyPage component={CreateExperiencePage} />}
                    />

                    <Route
                        path={ROUTES.EDIT_EXPERIENCE}
                        element={<LazyPage component={EditExperiencePage} />}
                    />

                    <Route
                        path={ROUTES.MY_EXPERIENCES}
                        element={<LazyPage component={MyExperiencesPage} />}
                    />


                    {/* QUESTION ROUTES */}

                    <Route
                        path={ROUTES.QUESTIONS}
                        element={<LazyPage component={QuestionsPage} />}
                    />

                    <Route
                        path={ROUTES.QUESTION_DETAILS}
                        element={<LazyPage component={QuestionDetailsPage} />}
                    />

                    <Route
                        path={ROUTES.CREATE_QUESTION}
                        element={<LazyPage component={CreateQuestionPage} />}
                    />

                    <Route
                        path={ROUTES.EDIT_QUESTION}
                        element={<LazyPage component={EditQuestionPage} />}
                    />

                    <Route
                        path={ROUTES.MY_QUESTIONS}
                        element={<LazyPage component={MyQuestionsPage} />}
                    />


                    {/* MESSAGING ROUTES */}

                    <Route
                        path={ROUTES.MESSAGE_REQUESTS}
                        element={<LazyPage component={MessageRequestsPage} />}
                    />

                    <Route
                        path={ROUTES.MESSAGES}
                        element={<LazyPage component={MessagesPage} />}
                    />

                    <Route
                        path={ROUTES.CONVERSATION}
                        element={<LazyPage component={MessagesPage} />}
                    />


                    {/* NOTIFICATIONS AND BOOKMARKS */}

                    <Route
                        path={ROUTES.NOTIFICATIONS}
                        element={<LazyPage component={NotificationsPage} />}
                    />

                    <Route
                        path={ROUTES.BOOKMARKS}
                        element={<LazyPage component={BookmarksPage} />}
                    />


                    {/* AI ROUTES */}

                    <Route
                        path={ROUTES.RESUME_ANALYZER}
                        element={<LazyPage component={ResumeAnalyzerPage} />}
                    />

                    <Route
                        path={ROUTES.AI_ASSISTANT}
                        element={<LazyPage component={AIAssistantPage} />}
                    />

                    <Route
                        path={ROUTES.AI_CONVERSATION}
                        element={<LazyPage component={AIAssistantPage} />}
                    />

                </Route>


                {/* ADMIN ROUTES */}

                <Route element={<AdminRoute />}>
                    <Route element={<AdminLayout />}>

                        <Route
                            path={ROUTES.ADMIN}
                            element={<LazyPage component={AdminDashboardPage} />}
                        />

                        <Route
                            path={ROUTES.ADMIN_USERS}
                            element={<LazyPage component={AdminUsersPage} />}
                        />

                        <Route
                            path={ROUTES.ADMIN_REPORTS}
                            element={<LazyPage component={AdminReportsPage} />}
                        />

                        <Route
                            path={ROUTES.ADMIN_KNOWLEDGE}
                            element={<LazyPage component={AdminKnowledgePage} />}
                        />

                    </Route>
                </Route>
            </Route>


            {/* ERROR ROUTES */}

            <Route
                path={ROUTES.FORBIDDEN}
                element={<LazyPage component={ForbiddenPage} />}
            />

            <Route
                path={ROUTES.NOT_FOUND}
                element={<LazyPage component={NotFoundPage} />}
            />

        </Routes>
    );
}