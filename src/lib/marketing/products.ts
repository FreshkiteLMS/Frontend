// Copy for the product pages (/products/:slug), carried over from the website.

export interface ProductPage {
  slug: string;
  color: string;
  badgeColor: string;
  name: string[];
  seoTitle: string;
  seoDescription: string;
  overviewTitle: string;
  featuresIntro: string;
  benefitsIntro: string;
  ctaText: string;
  features: { icon: string; title: string; description: string }[];
}

export const PRODUCT_PAGES: ProductPage[] = [
  {
    slug: "freshkite-lms",
    color: "#2563EB",
    badgeColor: "#93c5fd",
    name: ["Freshkite", "LMS"],
    seoTitle: "Learning Management System (LMS) for Institutes | Freshkite",
    seoDescription: "Freshkite LMS is a learning management system for training institutes and educators: courses, video lessons, assessments, batches and student progress.",
    overviewTitle: "Everything you need to run a world-class learning program",
    featuresIntro: "Built for the complete learning lifecycle — from content delivery to assessment and progress analytics.",
    benefitsIntro: "Freshkite LMS is designed for every stakeholder in the learning ecosystem.",
    ctaText: "Schedule a demo with Freshkite and see how the LMS can transform your institution's learning experience.",
    features: [
      {
        icon: "📚",
        title: "Course Management",
        description:
          "Create, organise, and publish structured courses with modules, lessons, and prerequisites — all from an intuitive admin interface.",
      },
      {
        icon: "🎬",
        title: "Video Learning",
        description:
          "Lesson videos play inside the course, next to the notes they explain, so students never have to leave the platform.",
      },
      {
        icon: "📊",
        title: "Progress Tracking",
        description:
          "Real-time dashboards show students and instructors exactly where they are in each course, what's completed, and what's next.",
      },
      {
        icon: "📄",
        title: "Documents & Resources",
        description:
          "Attach PDFs, slides, code files, and reference materials to any lesson so all study resources live alongside the content.",
      },
      {
        icon: "✅",
        title: "Assessments",
        description:
          "Add tests, assignments and spoken questions to a course, with AI-scored feedback on recorded answers.",
      },
      {
        icon: "🖥️",
        title: "Student Dashboard",
        description:
          "A personal dashboard showing enrolled courses, learning streaks, recent activity and what to continue next.",
      },
    ],
  },
  {
    slug: "school-erp",
    color: "#22C55E",
    badgeColor: "#86efac",
    name: ["School", "ERP"],
    seoTitle: "School ERP & Student Management System | Freshkite",
    seoDescription: "School ERP software for administrators, teachers, students and parents: attendance, academics, fees, timetables and communication in one system.",
    overviewTitle: "One platform for every stakeholder in your school",
    featuresIntro: "Covering every dimension of school management — from daily attendance to long-term academic tracking.",
    benefitsIntro: "School ERP serves every role — from the administrator in the office to the student in the classroom.",
    ctaText: "Schedule a demo with Freshkite and explore how School ERP can transform your institution's operations.",
    features: [
      {
        icon: "👨‍🎓",
        title: "Student Portal",
        description:
          "Students access timetables, results, attendance records, and school announcements through a personalised, mobile-friendly portal.",
      },
      {
        icon: "👩‍🏫",
        title: "Teacher Portal",
        description:
          "Teachers manage attendance, enter grades, view class schedules, and communicate with students and parents — all in one place.",
      },
      {
        icon: "🖥️",
        title: "Admin Dashboard",
        description:
          "A comprehensive admin view covering admissions, staff management, fee collection, and real-time operational reporting.",
      },
      {
        icon: "✅",
        title: "Attendance Management",
        description:
          "Mark and monitor student and staff attendance digitally. Generate reports, track trends, and notify parents of absences automatically.",
      },
      {
        icon: "📊",
        title: "Academic Tracking",
        description:
          "Track academic performance across subjects, terms, and years. Identify at-risk students early and report progress to all stakeholders.",
      },
      {
        icon: "⚙️",
        title: "School Operations",
        description:
          "Manage timetables, examination schedules, fee structures, library records, and transport — all within the ERP.",
      },
    ],
  },
  {
    slug: "prephire",
    color: "#8B5CF6",
    badgeColor: "#c4b5fd",
    name: ["PrepHire", "AI"],
    seoTitle: "PrepHire AI: AI Mock Interviews & Hiring | Freshkite",
    seoDescription: "PrepHire AI helps candidates practise interviews with an AI interviewer and get instant feedback, and helps recruiters discover assessed talent.",
    overviewTitle: "From preparation to placement — powered by AI",
    featuresIntro: "Everything needed to prepare candidates and connect them with the right opportunities.",
    benefitsIntro: "PrepHire serves candidates, companies, and institutions — completing the hiring loop for all three.",
    ctaText: "Schedule a demo with Freshkite and explore how PrepHire AI can accelerate placements at your institution.",
    features: [
      {
        icon: "🤖",
        title: "AI Mock Interviews",
        description:
          "Practice with an AI interviewer that asks contextual questions, evaluates answers in real time, and delivers detailed feedback on communication, accuracy, and confidence.",
      },
      {
        icon: "💻",
        title: "Coding Practice",
        description:
          "A curated library of DSA problems, system design challenges, and language-specific exercises — all solvable directly in the platform with instant evaluation.",
      },
      {
        icon: "📊",
        title: "Performance Analytics",
        description:
          "Track scores across technical, communication, and behavioural dimensions. Identify weak areas with drill-down reports after every session.",
      },
      {
        icon: "📈",
        title: "Progress Tracking",
        description:
          "Visualise improvement over time with streak tracking, skill heatmaps, and readiness scores — so candidates know exactly when they're interview-ready.",
      },
      {
        icon: "🏢",
        title: "Recruiter Dashboard",
        description:
          "Recruiters access a verified talent pool ranked by performance data. Filter by skill, score, domain, and readiness to find the right candidates faster.",
      },
      {
        icon: "🔍",
        title: "Candidate Discovery",
        description:
          "Replace CV screening with objective performance data. View candidate interview recordings, scores, and skill assessments before the first conversation.",
      },
    ],
  },
];
