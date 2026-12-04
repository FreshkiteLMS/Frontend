"use client";

import { use } from 'react';
import { CourseViewer } from '@/components/courses/course-viewer';

interface PageProps {
    params: Promise<{ courseId: string }>;
}

/** The course player; the header and learning sidebar come from the (learning) layout. */
export default function ViewCoursePage({ params }: PageProps) {
    const { courseId } = use(params);
    return <CourseViewer courseId={courseId} />;
}
