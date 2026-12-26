import type { CatalogCourse } from '@/types/catalog';
import type { Faq } from '@/components/marketing/ui';

/**
 * Search landing pages (/learn/:slug), one per search intent. Courses are matched
 * from the live catalog, so a page only ever lists what is actually published.
 * Add a topic only when there are published courses for it.
 */
export interface Topic {
    slug: string;
    /** Short label for navigation. */
    name: string;
    icon: string;
    color: string;
    seoTitle: string;
    seoDescription: string;
    h1: [plain: string, accent: string];
    intro: string;
    /** What you learn: true of the published curriculum. */
    points: { title: string; text: string }[];
    match: (course: CatalogCourse) => boolean;
    faqs: Faq[];
    related: string[];
}

const titled = (pattern: RegExp) => (c: CatalogCourse) => pattern.test(c.title);

export const TOPICS: Topic[] = [
    {
        slug: 'java-programming-course',
        name: 'Java programming',
        icon: '☕',
        color: '#F97316',
        seoTitle: 'Java Programming Course Online for Beginners | Freshkite',
        seoDescription: 'Learn Java online from JVM basics to OOP, collections, streams and Spring Boot. Structured lessons, coding problems and AI-scored practice questions.',
        h1: ['Java programming course,', 'from basics to Spring Boot'],
        intro: 'Start with variables and loops, build up to object-oriented programming, collections and multithreading, then use Java to create REST APIs with Spring Boot.',
        points: [
            { title: 'Core Java, in order', text: 'JVM, JRE and JDK, data types, operators, conditionals, loops, arrays and methods, each in its own module.' },
            { title: 'Object-oriented programming', text: 'Classes, objects, modifiers, packages and enums, followed by exception handling and generics.' },
            { title: 'Collections, streams and threads', text: 'The Java Collections Framework, iterators, lambda expressions, file handling and thread safety.' },
            { title: 'Spring Boot applications', text: 'MVC architecture, Hibernate and a worked project, for when you are ready to build back-end services.' },
        ],
        match: titled(/\bjava\b|spring\s*boot/i),
        faqs: [
            { q: 'Do I need to know another programming language first?', a: 'No. The Java course is marked beginner and starts with what the JVM, JRE and JDK are, before variables, data types and loops.' },
            { q: 'Is there Java coding practice as well as lessons?', a: 'Yes. A separate set of Java problems covers basic problems, recursion, sorting, searching and pattern printing, and the DSA problem set is also taught in Java.' },
            { q: 'Is there a free way to start learning Java?', a: 'Freshkite runs a free one-week Java and problem solving training for college students. You can register for it on the Free Java Training page.' },
        ],
        related: ['data-structures-and-algorithms', 'coding-practice'],
    },
    {
        slug: 'web-development-course',
        name: 'Web development',
        icon: '🌐',
        color: '#2563EB',
        seoTitle: 'Full Stack Web Development Course Online | Freshkite',
        seoDescription: 'Learn web development online: HTML, CSS, Git, JavaScript, TypeScript, React, Express, Next.js and Spring Boot, in structured courses with assignments.',
        h1: ['Full stack web development,', 'one course at a time'],
        intro: 'Go from your first HTML page to React interfaces and server-side APIs. Take the courses one by one, or together as a bundle in a recommended order.',
        points: [
            { title: 'Web foundations', text: 'HTML, CSS with Flexbox and Grid, responsive pages, and Git and GitHub for version control.' },
            { title: 'JavaScript and TypeScript', text: 'Functions, objects, the DOM and asynchronous code, then types, generics and safe API boundaries.' },
            { title: 'React, Express and Next.js', text: 'Components, hooks and lifecycle, a task management app, the App Router and Tailwind CSS.' },
            { title: 'Back-end development', text: 'Node.js with Express, or Java with Spring Boot, MVC architecture and Hibernate.' },
        ],
        match: c => c.category === 'web_development',
        faqs: [
            { q: 'In what order should I take the web development courses?', a: 'HTML, CSS and Git first, then JavaScript, then React and Express. TypeScript and Next.js build on those. Spring Boot is the Java route to the back end.' },
            { q: 'Are there practical assignments?', a: 'Yes. Most of the web development courses include assignments, and each course page shows how many before you enrol.' },
            { q: 'Can I buy all the web courses together?', a: 'Yes. Course bundles group related courses at one price. Current bundles and prices are in the course catalog.' },
        ],
        related: ['java-programming-course', 'coding-practice'],
    },
    {
        slug: 'data-structures-and-algorithms',
        name: 'Data structures & algorithms',
        icon: '⚡',
        color: '#8B5CF6',
        seoTitle: 'Data Structures and Algorithms Course in Java | Freshkite',
        seoDescription: 'Learn DSA online with Java: arrays to graphs, dynamic programming, common LeetCode patterns and a topic-wise problem set for coding interview preparation.',
        h1: ['Data structures and algorithms,', 'for coding interviews'],
        intro: 'Learn each data structure, the algorithms that use it and the patterns interviewers test, then practise them on a topic-wise problem set in Java.',
        points: [
            { title: 'Data structures', text: 'Arrays, linked lists, stacks, queues, hash tables, trees, graphs, heaps and tries, with their time and space costs.' },
            { title: 'Algorithms', text: 'Complexity analysis, searching, sorting, recursion, backtracking, greedy methods and dynamic programming.' },
            { title: 'Interview patterns', text: 'Core LeetCode patterns, dynamic programming patterns, and a repeatable way to approach a new problem.' },
            { title: 'Problem practice', text: 'Problems grouped by topic, from arrays and hashing to graphs, intervals and bit manipulation.' },
        ],
        match: titled(/data structure|algorithm|\bdsa\b/i),
        faqs: [
            { q: 'Which language are the DSA courses taught in?', a: 'Java. If Java is new to you, begin with the Java programming course and return to DSA afterwards.' },
            { q: 'Should I learn DSA theory or solve problems first?', a: 'Do both together. Study one structure, such as arrays or trees, then solve the problems for that topic before moving on.' },
            { q: 'Does this help with technical interview preparation?', a: 'Yes. The courses cover the patterns commonly used in coding interviews, and speaking practice questions let you rehearse explaining your approach aloud.' },
        ],
        related: ['coding-practice', 'ai-interview-practice'],
    },
    {
        slug: 'c-programming-course',
        name: 'C programming',
        icon: '🔧',
        color: '#0EA5E9',
        seoTitle: 'C Programming Course Online for Beginners | Freshkite',
        seoDescription: 'Learn C programming online: data types, loops, functions, arrays, pointers, structures, memory and bitwise operations, with interview practice questions.',
        h1: ['C programming course,', 'from variables to pointers'],
        intro: 'C shows you how memory and hardware really work. Build that foundation module by module, including the pointers and structures most beginners struggle with.',
        points: [
            { title: 'Programming basics', text: 'Variables, constants, data types, decision-making statements and loops.' },
            { title: 'Functions, arrays and strings', text: 'Writing functions, recursion, and working with arrays and strings.' },
            { title: 'Pointers and memory', text: 'Pointers, function pointers, structures, unions and storage classes.' },
            { title: 'Beyond the basics', text: 'Input and output, the preprocessor, header files, bitwise operators and enumerations.' },
        ],
        match: titled(/^c programming/i),
        faqs: [
            { q: 'Is C a good first programming language?', a: 'It can be. C has a small set of concepts and makes you think about memory, which helps later with C++, Java and embedded systems.' },
            { q: 'Is C useful for embedded systems?', a: 'Yes. Embedded software is commonly written in C, and Freshkite’s on-campus career program includes an embedded systems track that builds on it.' },
        ],
        related: ['data-structures-and-algorithms', 'java-programming-course'],
    },
    {
        slug: 'coding-practice',
        name: 'Coding practice',
        icon: '🧩',
        color: '#22C55E',
        seoTitle: 'Coding Practice Platform: Topic-wise Problems | Freshkite',
        seoDescription: 'Practise coding online with topic-wise problems in Java, from basic logic and recursion to graphs and dynamic programming, and track what you have solved.',
        h1: ['Coding practice,', 'topic by topic'],
        intro: 'Work through curated problems by topic and difficulty, mark your status as you go, and explain your approach to get scored feedback.',
        points: [
            { title: 'Grouped by topic', text: 'Arrays, two pointers, sliding window, stacks, trees, graphs, dynamic programming and more.' },
            { title: 'Beginner problems too', text: 'Basic problems, recursion, sorting, searching and pattern printing in Java.' },
            { title: 'Explain your logic', text: 'Describe how you would solve a problem and receive a score with feedback on your reasoning.' },
            { title: 'See your progress', text: 'Every problem has a status, so you always know what is solved and what is left in a topic.' },
        ],
        match: c => c.kind === 'problems',
        faqs: [
            { q: 'I am a beginner. Which problems should I start with?', a: 'Start with the basic Java problems: simple logic, recursion, sorting, searching and patterns. Move to the DSA problem set once those feel comfortable.' },
            { q: 'Can I see the topics before enrolling?', a: 'Yes. Open a course page to see its full list of sections and problems before you pay.' },
        ],
        related: ['data-structures-and-algorithms', 'java-programming-course'],
    },
    {
        slug: 'ai-interview-practice',
        name: 'AI speaking practice',
        icon: '🎙️',
        color: '#EC4899',
        seoTitle: 'AI Interview Practice & Spoken Answer Evaluation | Freshkite',
        seoDescription: 'Record spoken answers to technical interview questions in your browser and get an AI-scored report on each answer. Built into Freshkite programming courses.',
        h1: ['AI interview practice', 'for technical answers'],
        intro: 'Knowing an answer and explaining it clearly are different skills. Record your answer to a technical question and get an AI-scored report on what you said.',
        points: [
            { title: 'Questions from your course', text: 'Practice questions sit inside the course you are studying, so you rehearse what you have just learned.' },
            { title: 'Record in the browser', text: 'Answer out loud using your microphone. There is nothing extra to install.' },
            { title: 'AI-scored report', text: 'Each recorded answer is evaluated automatically and returned with a score and feedback you can act on.' },
            { title: 'Try again and improve', text: 'Use the feedback to give a clearer answer on your next attempt. The number of attempts per question is limited.' },
        ],
        match: c => c.counts.audioQuestions > 0,
        faqs: [
            { q: 'What do I need to use AI speaking practice?', a: 'A Freshkite account, access to a course that includes speaking practice, and a device with a microphone and a modern browser.' },
            { q: 'Does an AI score replace feedback from a mentor?', a: 'No. It is automated practice feedback, and it can be wrong. Use it to rehearse often, and ask a mentor when you want a human opinion.' },
            { q: 'Which subjects have speaking practice questions?', a: 'The courses listed on this page. Each card shows how many speaking practice questions the course includes.' },
        ],
        related: ['data-structures-and-algorithms', 'web-development-course'],
    },
];

export const findTopic = (slug: string) => TOPICS.find(t => t.slug === slug);
