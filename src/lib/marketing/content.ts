// Marketing content carried over from the Freshkite website (lib/constants.ts).
// One source for the homepage, /training, /products, /register and /contact.

import nishokImg from "@/assets/marketing/students/nishok.jpg";
import manikandanImg from "@/assets/marketing/students/manikandan.jpg";
import dineshImg from "@/assets/marketing/students/dinesh.jpg";
import rameshImg from "@/assets/marketing/students/ramesh.jpg";
import saraswathiImg from "@/assets/marketing/students/saraswathi.jpg";
import pravinImg from "@/assets/marketing/students/pravin.jpg";
import santhoshImg from "@/assets/marketing/students/santhosh.jpg";
import kamaliImg from "@/assets/marketing/students/kamali.jpg";
import rajavelImg from "@/assets/marketing/students/rajavel.jpg";
import dhilipanImg from "@/assets/marketing/students/dhilipan.jpg";
import balamuruganImg from "@/assets/marketing/team/balamurugan.jpg";
import saravananImg from "@/assets/marketing/team/saravanan.jpg";
import srinivasanImg from "@/assets/marketing/team/srinivasan.jpg";
import muthuImg from "@/assets/marketing/team/muthu.jpg";
import lmsImg from "@/assets/marketing/products/lms.png";
import erpImg from "@/assets/marketing/products/school-erp.png";
import prephireImg from "@/assets/marketing/products/prephire.png";

export const CONTACT = {
  phone1: "8489186717",
  phone2: "9840021301",
  whatsapp: "https://wa.me/918489186717",
  phone1Display: "+91 84891 86717",
  phone2Display: "+91 98400 21301",
  address: "KSMS Campus, Sivanandhapuram, Cuddalore OT, 607003, Tamil Nadu, India",
  addressShort: "KSMS Campus, Cuddalore OT, Tamil Nadu",
  email: "bala@freshkite.com",
};

export const FOUNDER = {
  name: "Bala Shanmugam",
  degree: "BE, NIT Trichy",
  experience: "20+ Years",
  companies: ["Qualcomm", "Amdocs"],
  role: "Founder & Lead Mentor",
};

export const STATS = [
  { value: "20+", label: "Years Industry Experience", color: "#2563EB" },
  { value: "NIT Trichy", label: "Founder's Alma Mater", color: "#FACC15" },
  { value: "57 LPA", label: "Top Placement Package", color: "#22C55E" },
  { value: "Lifetime", label: "Course Access", color: "#2563EB" },
];

// ─── Courses ──────────────────────────────────────────────────────────────────
export const COURSES = [
  {
    id: "web",
    icon: "🌐",
    title: "Web Development",
    color: "#2563EB",
    duration: "Est. 3–4 months",
    description:
      "Build production-grade full-stack applications using the same tools and frameworks used by top engineering teams worldwide.",
    topics: ["HTML & CSS", "JavaScript", "React.js", "Node.js", "Spring Boot", "REST APIs", "SQL & NoSQL", "Docker"],
  },
  {
    id: "ai",
    icon: "🤖",
    title: "AI Engineering",
    color: "#22C55E",
    duration: "Est. 3–4 months",
    description:
      "Build production-grade AI systems from scratch — LLM applications, semantic search, RAG pipelines, autonomous agents, and multi-agent orchestration. Real engineering, not just prompting.",
    topics: [
      "LLM Foundations",
      "Embeddings & Semantic Search",
      "Production RAG",
      "Tool Use & Function Calling",
      "AI Agents",
      "Multi-Agent Systems",
      "Evaluation & Guardrails",
      "Production & Scaling",
      "Capstone Project",
    ],
  },
  {
    id: "embedded",
    icon: "🔌",
    title: "Embedded Systems Engineering",
    color: "#FACC15",
    duration: "Est. 3–4 months",
    description:
      "Master professional embedded systems from the ground up — advanced C, Linux internals, WLAN stack, kernel development, and production debugging. The path top companies like Qualcomm hire from.",
    topics: [
      "Advanced C Programming",
      "Networking Fundamentals",
      "Linux System Programming",
      "Linux Kernel Development",
      "WLAN Stack",
      "Embedded Linux & Build Systems",
      "Performance & Debugging",
      "Capstone Project",
    ],
  },
  {
    id: "problem-solving",
    icon: "🧩",
    title: "Problem Solving",
    color: "#8B5CF6",
    duration: "Est. 1–2 months",
    description:
      "Build strong logical thinking across all major programming languages. Master the fundamentals every great engineer relies on daily.",
    topics: ["Python", "JavaScript", "Java", "C++", "OOP & Design", "Recursion", "Collections", "Patterns"],
  },
  {
    id: "dsa",
    icon: "⚡",
    title: "Advanced DSA",
    color: "#F97316",
    duration: "Est. 2–3 months",
    description:
      "Crack FAANG-level technical interviews with deep mastery of data structures and algorithms. Real problems, real strategies.",
    topics: ["Arrays & Strings", "Linked Lists", "Trees & Graphs", "Dynamic Programming", "Sliding Window", "Heaps & Backtracking"],
  },
  {
    id: "system-design",
    icon: "🏗️",
    title: "System Design",
    color: "#0EA5E9",
    duration: "Est. 2 months",
    description:
      "Learn to architect large-scale, production systems. From Low-Level Design patterns to High-Level distributed architectures.",
    topics: ["Low-Level Design", "High-Level Design", "Distributed Systems", "Databases & Caching", "Load Balancing", "Case Studies"],
  },
];

export const CAREER_FEATURES = [
  {
    icon: "📄",
    title: "Resume Review",
    description:
      "Expert feedback on your resume to highlight strengths and align with what top engineering teams look for.",
  },
  {
    icon: "🎯",
    title: "Mock Interviews",
    description:
      "Real interview simulations with detailed debrief sessions to sharpen your answers and build confidence.",
  },
  {
    icon: "🗣️",
    title: "Communication Skills",
    description:
      "Structured training on technical articulation, presentation, and professional communication for the workplace.",
  },
  {
    icon: "🧠",
    title: "Problem Solving",
    description:
      "Systematic frameworks for tackling analytical and engineering challenges under pressure — from coding to design.",
  },
];

export const PLACEMENTS = [
  {
    name: "Nishok",
    role: "Software Engineer",
    company: "Qualcomm",
    lpa: "57 LPA",
    qualifier: "B.E.",
    image: nishokImg,
    featured: true,
  },
  {
    name: "Manikandan",
    role: "Software Engineer",
    company: "Netgear",
    lpa: "18 LPA",
    qualifier: "B.E.",
    image: manikandanImg,
    featured: false,
  },
  {
    name: "Dinesh",
    role: "Software Engineer",
    company: "Max Linear",
    lpa: "12 LPA",
    qualifier: "",
    image: dineshImg,
    featured: false,
  },
  {
    name: "Ramesh",
    role: "Software Engineer",
    company: "Qualcomm",
    lpa: "10 LPA",
    qualifier: "",
    image: rameshImg,
    featured: false,
  },
  {
    name: "Saraswati",
    role: "Software Engineer",
    company: "Strive",
    lpa: "10 LPA",
    qualifier: "",
    image: saraswathiImg,
    featured: false,
  },
  {
    name: "Pravin",
    role: "Software Engineer",
    company: "Kirpaya",
    lpa: "8.5 LPA",
    qualifier: "B.E.",
    image: pravinImg,
    featured: false,
  },
  {
    name: "Santhosh",
    role: "Software Engineer",
    company: "Avasoft",
    lpa: "7 LPA",
    qualifier: "Diploma",
    image: santhoshImg,
    featured: false,
  },
  {
    name: "Kamali",
    role: "Software Developer",
    company: "Net Carbon Vision",
    lpa: "5 LPA",
    qualifier: "B.E.",
    image: kamaliImg,
    featured: false,
  },
  {
    name: "Rajavel",
    role: "Software Engineer",
    company: "Renault",
    lpa: "5 LPA",
    qualifier: "",
    image: rajavelImg,
    featured: false,
  },
  {
    name: "Dilipan",
    role: "Software Engineer",
    company: "Avasoft",
    lpa: "13 LPA",
    qualifier: "",
    image: dhilipanImg,
    featured: false,
  },
];

/** Derived from the published results above, so the counts can't drift from what is shown. */
export const PLACEMENT_COMPANIES = [...new Set(PLACEMENTS.map((p) => p.company))];

export const STEPS = [
  {
    step: "01",
    title: "Apply",
    description: "Submit your application online or visit our campus in Cuddalore.",
  },
  {
    step: "02",
    title: "Assessment",
    description: "Complete a brief aptitude and logical reasoning screening.",
  },
  {
    step: "03",
    title: "Join Batch",
    description: "Get enrolled in the next available cohort and meet your peers.",
  },
  {
    step: "04",
    title: "Build Projects",
    description: "Work on real-world projects across both phases of the program.",
  },
  {
    step: "05",
    title: "Interview Prep",
    description: "Intensive mock interviews, DSA drills, and HR round preparation.",
  },
  {
    step: "06",
    title: "Get Placed",
    description: "Land your first software engineering role with full placement support.",
  },
];

// ─── Training programs (ids match COURSES, so cards link to /training#<id>)
export const DOMAINS = [
  {
    id: "web",
    outcomes: ["Build and deploy a full-stack task management app", "Create REST APIs with Node.js and Spring Boot", "Work with SQL and NoSQL databases"],
    icon: "🌐",
    title: "Web Development",
    color: "#2563EB",
    skills: ["HTML & CSS", "React.js", "Node.js", "Java Spring Boot", "REST APIs", "SQL & NoSQL"],
    description:
      "Master full-stack web development from scratch. Build production-grade applications used by real users.",
  },
  {
    id: "ai",
    outcomes: ["Build LLM apps and RAG pipelines", "Create AI agents and multi-agent systems", "Evaluate AI output and add guardrails"],
    icon: "🤖",
    title: "AI Engineering",
    color: "#22C55E",
    skills: ["LLM Foundations", "Embeddings & Semantic Search", "Production RAG", "AI Agents", "Multi-Agent Systems", "Evaluation & Guardrails"],
    description:
      "Build production AI systems — LLM apps, RAG pipelines, autonomous agents, and multi-agent orchestration.",
  },
  {
    id: "embedded",
    outcomes: ["Write and debug advanced C", "Program the Linux system and kernel", "Understand the WLAN stack"],
    icon: "🔌",
    title: "Embedded Systems Engineering",
    color: "#FACC15",
    skills: ["Advanced C Programming", "Linux System Programming", "Linux Kernel Development", "WLAN Stack", "Embedded Linux", "Performance & Debugging"],
    description:
      "Master professional embedded systems — advanced C, Linux internals, WLAN stack, and kernel development used at Qualcomm-level companies.",
  },
  {
    id: "dsa",
    outcomes: ["Solve interview-level DSA problems", "Build Java low-level design projects", "Design large distributed systems"],
    icon: "⚡",
    title: "DSA & System Design",
    color: "#F97316",
    skills: ["Arrays & Trees & Graphs", "Dynamic Programming", "Sliding Window", "Low-Level Design", "High-Level Design", "Distributed Systems"],
    description:
      "Crack FAANG-level technical interviews with deep DSA mastery, then architect large-scale systems with Low-Level and High-Level Design patterns.",
  },
];

// ─── The nine-month curriculum, from the program brochure ────────────────────
export const PHASES = [
  {
    title: "Phase I: Strong foundations",
    length: "3 months",
    items: [
      "Programming basics, OOP, collections and threads",
      "Front-end skills and core JavaScript: DOM, promises and callbacks",
      "Database management",
      "Docker, Kubernetes, Helm, Jenkins, Terraform and ArgoCD",
    ],
    projects: ["Task management app with React and Node.js", "The same app with Java Spring Boot", "A web app deployed on Kubernetes"],
  },
  {
    title: "Phase II: Advanced learning",
    length: "6 months",
    items: [
      "Hands-on generative AI, guided by industry experts",
      "DSA problems and technical interview practice",
      "Low-level and high-level system design",
      "GSoC and open-source contribution",
    ],
    projects: ["Railway booking system design in Java", "Hotel management system design in Java"],
  },
];

// ─── Why Freshkite differentiators ───────────────────────────────────────────
export const WHY_US = [
  {
    icon: "🎯",
    title: "100% Practical Learning",
    description:
      "Every session involves building something real. No passive watching — you write code, debug errors, and ship projects from day one.",
  },
  {
    icon: "📡",
    title: "Live Interactive Classes",
    description:
      "All sessions are live with your mentor and cohort. Ask questions in real time, get immediate feedback, and learn through discussion.",
  },
  {
    icon: "🧑‍🏫",
    title: "Industry Expert Mentor",
    description:
      "Learn directly from Bala Shanmugam — 20+ years at Qualcomm & Amdocs. Real-world war stories, not textbook examples.",
  },
  {
    icon: "🏗️",
    title: "Build a Real Portfolio",
    description:
      "Graduate with production-grade projects on GitHub — a Task Manager, AI application, and system design case studies employers actually care about.",
  },
  {
    icon: "👥",
    title: "Small Batch Sizes",
    description:
      "We keep cohorts small on purpose. Personal attention, peer collaboration, and a mentor who actually knows your name.",
  },
  {
    icon: "💰",
    title: "Accessible Fees",
    description:
      "High-quality software education at fees designed for every student — not just those who can afford expensive bootcamps.",
  },
];

// ─── YouTube Videos ───────────────────────────────────────────────────────────
export const YT_VIDEOS = [
  {
    videoId: "GaEsqLTdZRc",
    title: "Possible to get a software job without a degree?",
    description: "Bala Shanmugam explains how Freshkite trains anyone — degree or not — to land a real software engineering role.",
  },
  {
    videoId: "ZEP8Rko_TAI",
    title: "Why an 18-year-old turned down 5 LPA — Dhakshan's Story",
    description: "Freshkite student Dhakshan shares his placement journey, why he held out for better, and what the training gave him.",
  },
];

export const YT_SHORTS = [
  { videoId: "q18WtfsknCo" },
  { videoId: "m7hsqlAaIh4" },
  { videoId: "RQpoXUI0x08" },
  { videoId: "ALu2FU-dSsY" },
  { videoId: "N2_1MET50Nk" },
];

// ─── Products ─────────────────────────────────────────────────────────────────
export const PRODUCTS = [
  {
    id: "freshkite-lms",
    name: "Freshkite LMS",
    icon: "🎓",
    tagline: "Complete learning management for modern education",
    image: lmsImg,
    description:
      "A complete learning management platform where students can access courses, videos, documents, assignments, learning paths, and progress tracking in one place.",
    overview:
      "Freshkite LMS is built for institutions and educators who want to deliver structured, engaging learning experiences. From course creation to student progress tracking, every feature is designed to reduce administrative overhead while maximizing learning outcomes. Whether you run a training institute, university, or corporate learning program, Freshkite LMS adapts to your workflow.",
    features: [
      "Course Management",
      "Video Learning",
      "Learning Progress Tracking",
      "Documents & Resources",
      "Assessments",
      "Student Dashboard",
    ],
    color: "#2563EB",
    buttonLabel: "Explore LMS",
    href: "/products/freshkite-lms",
    benefits: [
      {
        title: "Training Institutes",
        description:
          "Deliver structured programs with clear learning paths, assignments, and progress tracking for each student cohort.",
      },
      {
        title: "Educators & Mentors",
        description:
          "Upload course content, set assessments, and monitor student performance — all from one dashboard.",
      },
      {
        title: "Students & Learners",
        description:
          "Access all your courses, videos, and resources in one place. Track your own progress and stay on schedule.",
      },
    ],
  },
  {
    id: "school-erp",
    name: "School ERP",
    icon: "🏫",
    tagline: "All-in-one school management platform",
    image: erpImg,
    description:
      "An all-in-one school management system that streamlines administration, student management, academic operations, and communication.",
    overview:
      "School ERP brings every aspect of institutional management under one roof. Administrators manage operations, teachers handle academics, and students access their information — all through purpose-built portals. Designed to eliminate manual paperwork and fragmented systems, School ERP helps schools run efficiently and communicate effectively with every stakeholder.",
    features: [
      "Student Portal",
      "Teacher Portal",
      "Admin Dashboard",
      "Attendance Management",
      "Academic Tracking",
      "School Operations",
    ],
    color: "#22C55E",
    buttonLabel: "Explore ERP",
    href: "/products/school-erp",
    benefits: [
      {
        title: "School Administrators",
        description:
          "Manage admissions, staff, fees, and operations from a single admin dashboard with real-time reporting.",
      },
      {
        title: "Teachers & Faculty",
        description:
          "Record attendance, update grades, plan academics, and communicate with students and parents easily.",
      },
      {
        title: "Students & Parents",
        description:
          "Access timetables, results, attendance records, and school announcements through a dedicated portal.",
      },
    ],
  },
  {
    id: "prephire",
    name: "PrepHire AI",
    icon: "⚡",
    tagline: "AI-powered interview prep and talent discovery",
    image: prephireImg,
    description:
      "An AI-powered interview preparation and hiring platform helping students practice interviews while enabling companies to discover and recruit talent.",
    overview:
      "PrepHire AI bridges the gap between candidates and companies. Students practice technical and HR interviews with an AI interviewer that gives instant, detailed feedback. Recruiters get access to a verified talent pool with performance analytics — replacing guesswork with data-driven hiring. For educational institutions, PrepHire completes the placement pipeline from preparation to placement.",
    features: [
      "AI Mock Interviews",
      "Coding Practice",
      "Performance Analytics",
      "Progress Tracking",
      "Recruiter Dashboard",
      "Candidate Discovery",
    ],
    color: "#8B5CF6",
    buttonLabel: "Explore PrepHire",
    href: "/products/prephire",
    benefits: [
      {
        title: "Students & Job Seekers",
        description:
          "Practice interviews with AI, get instant feedback, and build confidence before walking into the real thing.",
      },
      {
        title: "Companies & Recruiters",
        description:
          "Discover pre-assessed candidates, review performance data, and hire faster with greater confidence.",
      },
      {
        title: "Educational Institutions",
        description:
          "Track student interview readiness, identify skill gaps, and measure placement outcomes across batches.",
      },
    ],
  },
];

export const TEAM = [
  {
    name: "Balamurugan",
    role: "Senior Mentor | HCLTech",
    bio: "Software professional at HCLTech with hands-on industry experience in building production systems. Brings real-world engineering perspective to Freshkite and helps students cross the gap from learning to landing top software roles.",
    image: balamuruganImg,
  },
  {
    name: "Saravanan",
    role: "Senior Mentor",
    bio: "Experienced software professional with deep expertise in full-stack development, system architecture, and guiding engineers through career transitions.",
    image: saravananImg,
  },
  {
    name: "Srinivasan",
    role: "Senior Mentor",
    bio: "Seasoned technology professional with decades of hands-on experience in software engineering, mentoring, and building production systems.",
    image: srinivasanImg,
  },
  {
    name: "Muthu",
    role: "Mentor",
    bio: "Software engineering expert dedicated to helping students build strong technical foundations and real-world problem-solving skills.",
    image: muthuImg,
  },
];

// ─── Free one-week Java & Problem Solving training (/register) ──────────────
export const FREE_TRAINING = {
  badge: "100% Free Training · 3-Month Internship · Placements",
  headline: "Launch Your Software Engineering Journey",
  subheadline: "Free One-Week Java & Problem Solving Training + 3-Month Internship with Placements",
  description:
    "Build a strong foundation in Java programming and problem solving through focused, hands-on training designed for college students. Top performers move on to a three-month internship with placement support.",
  cta: "Register for Free Training",
  highlights: [
    "100% free one-week training program",
    "Learn Java programming fundamentals",
    "Develop logical thinking and problem-solving skills",
    "Strengthen your programming foundation",
    "Three-month internship for students who perform well in the training",
    "Placement support for internship students",
  ],
  eligibility:
    "Students who perform well during the one-week training are selected for a three-month internship with placement support. Selection is based on performance during the training.",
  submitLabel: "Apply for Free Training",
  submittingLabel: "Submitting Registration...",
  successTitle: "Registration Successful!",
  successMessage:
    "Thank you for registering for Freshkite's free Java and Problem Solving training program. Your details have been submitted successfully.",
};

/** Suggested departments on /register; "Other" lets students type their own. */
export const BRANCH_OPTIONS = [
  "Computer Science and Engineering",
  "Information Technology",
  "Electronics and Communication Engineering",
  "Electrical and Electronics Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Artificial Intelligence and Data Science",
];

export type Course = (typeof COURSES)[number];
export type Product = (typeof PRODUCTS)[number];

/** The fields a student fills in on /register. */
export interface RegistrationInput {
  fullName: string;
  email: string;
  phoneNumber: string;
  collegeName: string;
  branch: string;
}
