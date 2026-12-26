import { SignupForm } from '@/components/auth/signup-form';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
    title: 'Create a Free Account | Freshkite',
    description: 'Sign up free on Freshkite to explore programming courses, read every curriculum and start learning online.',
    path: '/signup',
});

export default function SignupPage() {
    return <SignupForm />;
}
