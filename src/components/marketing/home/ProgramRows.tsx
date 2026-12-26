import Link from 'next/link';
import {
    Atom, Blocks, Bot, Braces, BrainCircuit, Container, Cpu, Database, Hammer, Hexagon, Layers, Leaf, Network, SearchCheck, Server, ShieldCheck,
    TrendingUp, Users, Wifi, type LucideIcon,
} from 'lucide-react';
import { DOMAINS } from '@/lib/marketing/content';
import { PROGRAM_BLURB, PROGRAM_SKILLS, programTopics, type SkillIcon } from '@/lib/marketing/program-skills';
import { Arrow } from '../ui';

const ICONS: Record<SkillIcon, LucideIcon> = {
    react: Atom, node: Hexagon, spring: Leaf, script: Braces, database: Database, docker: Container,
    model: BrainCircuit, search: SearchCheck, agent: Bot, agents: Users, shield: ShieldCheck,
    chip: Cpu, wifi: Wifi, kernel: Layers, build: Hammer,
    graph: Network, steps: TrendingUp, blocks: Blocks, layers: Layers, servers: Server,
};

/** The training programs with the skills each one teaches. A whole row opens that program. */
export function ProgramRows() {
    return (
        <ul className="flex flex-1 flex-col gap-2">
            {DOMAINS.map(d => (
                <li key={d.id} className="group relative flex flex-1 items-center gap-3.5 rounded-xl border border-white/10 bg-white/[0.04] p-3 transition-colors duration-200 hover:border-white/25 hover:bg-white/[0.08]">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xl" style={{ backgroundColor: `${d.color}26`, border: `1px solid ${d.color}59` }} aria-hidden="true">{d.icon}</span>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                            <h3 className="text-sm font-bold leading-snug text-white">
                                <Link href={`/training#${d.id}`} className="after:absolute after:inset-0">{d.title}</Link>
                            </h3>
                            <span className="max-sm:hidden inline-flex shrink-0 items-center gap-1 text-xs text-slate-400 transition-colors group-hover:text-white">
                                {programTopics(d.id).length} topics <Arrow className="h-3 w-3 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none" />
                            </span>
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{PROGRAM_BLURB[d.id]}</p>
                        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={`Skills in ${d.title}`}>
                            {PROGRAM_SKILLS[d.id].map((s, i) => {
                                const Icon = ICONS[s.icon];
                                return (
                                    <li key={s.topic} className={`${i > 2 ? 'max-sm:hidden ' : ''}inline-flex items-center gap-1 rounded-md bg-white/[0.07] px-2 py-1 text-[11px] font-medium leading-none text-slate-200`}>
                                        <Icon className="h-3 w-3" style={{ color: d.color }} aria-hidden="true" />{s.topic}
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </li>
            ))}
        </ul>
    );
}
