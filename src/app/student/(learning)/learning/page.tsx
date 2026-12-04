"use client";

import { Suspense } from 'react';
import { MyLearningPage } from '@/components/student/my-learning-page';

export default function StudentLearningPage() {
    return (
        <Suspense fallback={null}>
            <MyLearningPage />
        </Suspense>
    );
}
