import { Coffee, Instagram, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { GitHubIcon, GITHUB_REPO_URL } from '../common/GitHubIcon';
import { DiscordIcon, DISCORD_URL, INSTAGRAM_URL, KOFI_URL } from '../common/SocialIcons';
import { ScrollSection } from './ScrollSection';

export function CommunitySection() {
  const { t } = useLanguage();
  const c = t.home.community;

  const links = [
    {
      href: GITHUB_REPO_URL,
      icon: <GitHubIcon className="h-6 w-6" />,
      ...c.github,
      accent: 'text-white bg-white/10 border-white/20',
      hover: 'hover:border-white/40',
    },
    {
      href: DISCORD_URL,
      icon: <DiscordIcon className="h-6 w-6" />,
      ...c.discord,
      accent: 'text-indigo-300 bg-indigo-500/15 border-indigo-400/30',
      hover: 'hover:border-indigo-400/60',
    },
    {
      href: INSTAGRAM_URL,
      icon: <Instagram className="h-6 w-6" />,
      ...c.instagram,
      accent: 'text-pink-300 bg-pink-500/15 border-pink-400/30',
      hover: 'hover:border-pink-400/60',
    },
    {
      href: KOFI_URL,
      icon: <Coffee className="h-6 w-6" />,
      ...c.kofi,
      accent: 'text-amber-300 bg-amber-500/15 border-amber-400/30',
      hover: 'hover:border-amber-400/60',
    },
  ];

  return (
    <section className="relative bg-gray-900 py-16 md:py-24">
      <div className="container">
        <ScrollSection animationType="fade-up" className="mx-auto mb-10 max-w-2xl text-center md:mb-14">
          <h2 className="mb-4 text-3xl font-bold text-white md:text-4xl">{c.title}</h2>
          <p className="text-lg leading-relaxed text-gray-400">{c.subtitle}</p>
        </ScrollSection>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {links.map((link, index) => (
            <ScrollSection key={link.href} animationType="fade-up" delay={index * 80}>
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`group flex h-full flex-col rounded-2xl border border-gray-700/60 bg-gray-800/50 p-6 transition-all duration-300 hover:-translate-y-1 hover:bg-gray-800/80 ${link.hover}`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-xl border ${link.accent}`}>
                    {link.icon}
                  </span>
                  <ArrowUpRight className="h-5 w-5 text-gray-500 transition-colors group-hover:text-white" />
                </div>
                <h3 className="mb-2 text-lg font-bold text-white">{link.title}</h3>
                <p className="text-sm leading-relaxed text-gray-400">{link.description}</p>
              </a>
            </ScrollSection>
          ))}
        </div>
      </div>
    </section>
  );
}
