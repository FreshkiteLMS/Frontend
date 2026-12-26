import type { ReactNode } from 'react';
import { Inter } from 'next/font/google';
import { SiteNavbar } from './SiteNavbar';
import { SiteFooter } from './SiteFooter';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

/**
 * Frame of every public page: the website's typeface, navigation and footer.
 * `force-light` keeps the site's own colours whatever theme the visitor uses in
 * the app (see the dark variant in globals.css).
 */
export function SiteShell({ children, overHero = true }: { children: ReactNode; overHero?: boolean }) {
    return (
        <div className={`site force-light ${inter.variable} min-h-screen overflow-x-clip`}>
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-white focus:text-[#0F172A] focus:font-semibold focus:px-4 focus:py-2 focus:rounded-lg">
                Skip to content
            </a>
            <SiteNavbar overHero={overHero} />
            <main id="main" className={overHero ? '' : 'pt-16'}>{children}</main>
            <SiteFooter />
        </div>
    );
}
