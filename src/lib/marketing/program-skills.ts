import { COURSES } from './content';

/** Which icon a skill badge shows; drawn in ProgramRows. */
export type SkillIcon = 'script' | 'react' | 'node' | 'spring' | 'database' | 'docker' | 'model' | 'search' | 'agent' | 'agents'
    | 'shield' | 'chip' | 'kernel' | 'wifi' | 'build' | 'graph' | 'steps' | 'blocks' | 'layers' | 'servers';

/** COURSES entries behind each homepage program; DSA and system design are one program there. */
const PROGRAM_COURSES: Record<string, string[]> = { web: ['web'], ai: ['ai'], embedded: ['embedded'], dsa: ['dsa', 'system-design'] };

/** Every topic a program teaches, from the training curriculum. */
export const programTopics = (id: string) => COURSES.filter(c => PROGRAM_COURSES[id]?.includes(c.id)).flatMap(c => c.topics);

/** Skills previewed for each program. Every topic must be in that program's curriculum (tested). */
export const PROGRAM_SKILLS: Record<string, { topic: string; icon: SkillIcon }[]> = {
    web: [
        { topic: 'React.js', icon: 'react' }, { topic: 'Node.js', icon: 'node' }, { topic: 'Spring Boot', icon: 'spring' },
        { topic: 'JavaScript', icon: 'script' }, { topic: 'SQL & NoSQL', icon: 'database' }, { topic: 'Docker', icon: 'docker' },
    ],
    ai: [
        { topic: 'LLM Foundations', icon: 'model' }, { topic: 'Production RAG', icon: 'search' }, { topic: 'AI Agents', icon: 'agent' },
        { topic: 'Multi-Agent Systems', icon: 'agents' }, { topic: 'Evaluation & Guardrails', icon: 'shield' },
    ],
    embedded: [
        { topic: 'Advanced C Programming', icon: 'chip' }, { topic: 'WLAN Stack', icon: 'wifi' }, { topic: 'Linux Kernel Development', icon: 'kernel' },
        { topic: 'Embedded Linux & Build Systems', icon: 'build' },
    ],
    dsa: [
        { topic: 'Trees & Graphs', icon: 'graph' }, { topic: 'Dynamic Programming', icon: 'steps' }, { topic: 'Low-Level Design', icon: 'blocks' },
        { topic: 'High-Level Design', icon: 'layers' }, { topic: 'Distributed Systems', icon: 'servers' },
    ],
};

/** One line per program for tight spaces. */
export const PROGRAM_BLURB: Record<string, string> = {
    web: 'Build and deploy full-stack apps',
    ai: 'LLM apps, RAG pipelines and agents',
    embedded: 'Advanced C, Linux and the WLAN stack',
    dsa: 'Interview problems and system design',
};
