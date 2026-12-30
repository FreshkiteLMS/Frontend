"use client";

import { Suspense } from 'react';
import { StudentDashboard } from '@/components/dashboard/student-dashboard';
import { Loader2 } from 'lucide-react';

/**
 * The student's main dashboard, open to every student. Someone with no courses
 * yet sees its empty state, which links to the store, and is never redirected.
 * The header and learning sidebar come from the (learning) layout.
 */
export default function StudentPage() {
    return (
        <Suspense fallback={
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
                <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                <p className="text-gray-500 font-medium">Preparing your workspace...</p>
            </div>
        }>
            <StudentDashboard />
        </Suspense>
    );
}
