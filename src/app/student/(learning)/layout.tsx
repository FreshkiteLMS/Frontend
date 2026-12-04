import type { ReactNode } from 'react';
import { StudentShell } from '@/components/student/student-shell';

/** Student learning area: overview, My Learning and the course player share the persistent sidebar. */
export default function StudentLearningLayout({ children }: { children: ReactNode }) {
    return <StudentShell>{children}</StudentShell>;
}
