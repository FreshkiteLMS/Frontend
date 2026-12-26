
import { LoginForm } from '@/components/auth/login-form';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
    title: 'Student Login | Freshkite',
    description: 'Log in to Freshkite to continue your courses, coding practice, assessments and live sessions.',
    path: '/login',
});

export default function LoginPage() {
    return <LoginForm />;
}
