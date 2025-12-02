import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useTranslation } from '../i18n/LanguageContext';
import { PermissionsTable } from '../components/tournaments/PermissionsTable';
import {
  BookOpen,
  ChevronRight,
  ArrowLeft,
  Trophy,
  Play,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  FileText,
  Target,
  Shield
} from 'lucide-react';
import { useSwipeBack } from '../hooks/useSwipeBack';

export function TournamentGuidePage() {
  const t = useTranslation();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<string>('');

  // Swipe back gesture for mobile
  useSwipeBack({ onSwipeBack: () => navigate('/tournaments') });

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      setActiveSection(sectionId);
    }
  };

  // Update active section on scroll
  useEffect(() => {
    const sections = [
      'introduction',
      'before-starting',
      'permissions',
      'creating',
      'during',
      'after',
      'glossary',
      'faq'
    ];

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-20% 0px -70% 0px',
        threshold: 0
      }
    );

    sections.forEach((sectionId) => {
      const element = document.getElementById(sectionId);
      if (element) {
        observer.observe(element);
      }
    });

    return () => {
      sections.forEach((sectionId) => {
        const element = document.getElementById(sectionId);
        if (element) {
          observer.unobserve(element);
        }
      });
    };
  }, []);

  return (
    <>
      <SEO
        title={t.tournaments.tournamentGuide.title}
        description={t.tournaments.tournamentGuide.description}
        path="/tournaments/guide"
        keywords={['tournament', 'guide', 'organizer', 'lorcana', 'help']}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto px-4 md:px-0 py-8">
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={() => navigate('/tournaments')}
              className="text-gray-400 hover:text-white mb-4 flex items-center gap-2"
            >
              <ArrowLeft size={20} />
              {t.tournaments.tournamentGuide.backToTournaments}
            </button>

            <h1 className="text-3xl md:text-4xl font-bold mb-4 flex items-center gap-3">
              <BookOpen className="text-indigo-400" size={36} />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-600">
                {t.tournaments.tournamentGuide.title}
              </span>
            </h1>
            <p className="text-gray-300 text-lg">
              {t.tournaments.tournamentGuide.subtitle}
            </p>
          </div>

          {/* Two-column layout */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Table of Contents - Sticky Sidebar */}
            <aside className="lg:col-span-1">
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 lg:sticky lg:top-4">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <FileText size={20} className="text-indigo-400" />
                  {t.tournaments.tournamentGuide.tableOfContents}
                </h2>
                <nav className="space-y-2">
                  {[
                    { id: 'introduction', label: t.tournaments.tournamentGuide.sections.introduction, icon: Target },
                    { id: 'before-starting', label: t.tournaments.tournamentGuide.sections.beforeStarting, icon: AlertCircle },
                    { id: 'permissions', label: t.tournaments.admin.permissionsTitle || 'Tableau des permissions', icon: Shield },
                    { id: 'creating', label: t.tournaments.tournamentGuide.sections.creating, icon: Trophy },
                    { id: 'during', label: t.tournaments.tournamentGuide.sections.during, icon: Play },
                    { id: 'after', label: t.tournaments.tournamentGuide.sections.after, icon: CheckCircle },
                    { id: 'glossary', label: t.tournaments.tournamentGuide.sections.glossary, icon: BookOpen },
                    { id: 'faq', label: t.tournaments.tournamentGuide.sections.faq, icon: HelpCircle },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => scrollToSection(item.id)}
                        className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center gap-2 text-sm ${
                          activeSection === item.id
                            ? 'bg-indigo-600 text-white'
                            : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                        }`}
                      >
                        <Icon size={16} />
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </aside>

            {/* Main Content */}
            <div className="lg:col-span-3 space-y-4 md:space-y-8">
              {/* Introduction */}
              <section id="introduction" className="p-3 md:p-6 md:bg-gray-800 md:rounded-xl md:border md:border-gray-700">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <Target className="text-indigo-400" size={28} />
                  {t.tournaments.tournamentGuide.sections.introduction}
                </h2>
                <div className="space-y-4 text-gray-300">
                  {t.tournaments.tournamentGuide.introduction.paragraphs.map((paragraph: string, index: number) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </section>

              {/* Before Starting */}
              <section id="before-starting" className="p-3 md:p-6 md:bg-gray-800 md:rounded-xl md:border md:border-gray-700">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <AlertCircle className="text-amber-400" size={28} />
                  {t.tournaments.tournamentGuide.sections.beforeStarting}
                </h2>
                <div className="space-y-6">
                  {t.tournaments.tournamentGuide.beforeStarting.items.map((item: any, index: number) => (
                    <div key={index} className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                      <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
                        <ChevronRight className="text-indigo-400" size={20} />
                        {item.title}
                      </h3>
                      <p className="text-gray-300">{item.description}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Permissions */}
              <section id="permissions" className="p-3 md:p-6 md:bg-gray-800 md:rounded-xl md:border md:border-gray-700">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                  <Shield size={28} className="text-purple-400" />
                  {t.tournaments.admin.permissionsTitle || 'Tableau des permissions'}
                </h2>
                <PermissionsTable />
              </section>

              {/* Creating a Tournament */}
              <section id="creating" className="p-3 md:p-6 md:bg-gray-800 md:rounded-xl md:border md:border-gray-700">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <Trophy className="text-amber-400" size={28} />
                  {t.tournaments.tournamentGuide.sections.creating}
                </h2>
                <div className="space-y-6">
                  {t.tournaments.tournamentGuide.creating.steps.map((step: any, index: number) => (
                    <div key={index} className="bg-gray-900/50 rounded-lg p-5 border border-gray-700">
                      <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center font-bold text-white">
                          {index + 1}
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-white mb-2">{step.title}</h3>
                          <p className="text-gray-300 mb-3">{step.description}</p>
                          {step.tips && step.tips.length > 0 && (
                            <div className="bg-indigo-900/20 border border-indigo-700/50 rounded-lg p-3">
                              <p className="text-sm font-medium text-indigo-300 mb-2">💡 {t.tournaments.tournamentGuide.tipsLabel}</p>
                              <ul className="text-sm text-gray-300 space-y-1">
                                {step.tips.map((tip: string, tipIndex: number) => (
                                  <li key={tipIndex} className="flex items-start gap-2">
                                    <span className="text-indigo-400">•</span>
                                    <span>{tip}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* During the Tournament */}
              <section id="during" className="p-3 md:p-6 md:bg-gray-800 md:rounded-xl md:border md:border-gray-700">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <Play className="text-green-400" size={28} />
                  {t.tournaments.tournamentGuide.sections.during}
                </h2>
                <div className="space-y-6">
                  {t.tournaments.tournamentGuide.during.tasks.map((task: any, index: number) => (
                    <div key={index} className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                      <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
                        <ChevronRight className="text-green-400" size={20} />
                        {task.title}
                      </h3>
                      <p className="text-gray-300 mb-3">{task.description}</p>
                      {task.actions && task.actions.length > 0 && (
                        <ul className="space-y-2">
                          {task.actions.map((action: string, actionIndex: number) => (
                            <li key={actionIndex} className="flex items-start gap-2 text-sm text-gray-300">
                              <CheckCircle className="text-green-400 flex-shrink-0 mt-0.5" size={16} />
                              <span>{action}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* After the Tournament */}
              <section id="after" className="p-3 md:p-6 md:bg-gray-800 md:rounded-xl md:border md:border-gray-700">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <CheckCircle className="text-purple-400" size={28} />
                  {t.tournaments.tournamentGuide.sections.after}
                </h2>
                <div className="space-y-4 text-gray-300">
                  <ul className="space-y-3">
                    {t.tournaments.tournamentGuide.after.items.map((item: string, index: number) => (
                      <li key={index} className="flex items-start gap-3">
                        <ChevronRight className="text-purple-400 flex-shrink-0 mt-1" size={20} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* Glossary */}
              <section id="glossary" className="p-3 md:p-6 md:bg-gray-800 md:rounded-xl md:border md:border-gray-700">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <BookOpen className="text-cyan-400" size={28} />
                  {t.tournaments.tournamentGuide.sections.glossary}
                </h2>
                <div className="space-y-4">
                  {t.tournaments.tournamentGuide.glossary.terms.map((term: any, index: number) => (
                    <div key={index} className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
                      <h3 className="text-lg font-semibold text-white mb-2">{term.term}</h3>
                      <p className="text-gray-300">{term.definition}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* FAQ */}
              <section id="faq" className="p-3 md:p-6 md:bg-gray-800 md:rounded-xl md:border md:border-gray-700">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                  <HelpCircle className="text-pink-400" size={28} />
                  {t.tournaments.tournamentGuide.sections.faq}
                </h2>
                <div className="space-y-4">
                  {t.tournaments.tournamentGuide.faq.questions.map((item: any, index: number) => (
                    <details key={index} className="bg-gray-900/50 rounded-lg border border-gray-700">
                      <summary className="cursor-pointer p-4 font-medium text-white hover:bg-gray-700/50 transition-colors rounded-lg">
                        {item.question}
                      </summary>
                      <div className="p-4 pt-0 text-gray-300">
                        {item.answer}
                      </div>
                    </details>
                  ))}
                </div>
              </section>

              {/* Call to Action */}
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl p-8 border border-indigo-500">
                <h2 className="text-2xl font-bold text-white mb-4">{t.tournaments.tournamentGuide.cta.title}</h2>
                <p className="text-white/90 mb-6">{t.tournaments.tournamentGuide.cta.description}</p>
                <button
                  onClick={() => navigate('/tournaments/new')}
                  className="px-6 py-3 bg-white text-indigo-600 rounded-lg font-semibold hover:bg-gray-100 transition-all transform hover:scale-105 shadow-lg flex items-center gap-2"
                >
                  <Trophy size={20} />
                  {t.tournaments.tournamentGuide.cta.button}
                </button>
              </div>

              {/* Discord Support */}
              <div className="p-3 md:p-8 md:bg-gradient-to-r md:from-blue-600 md:to-indigo-600 md:rounded-xl md:border md:border-blue-500">
                <h2 className="text-2xl font-bold text-white mb-4">{t.tournaments.tournamentGuide.discord.title}</h2>
                <p className="text-white/90 mb-6">
                  {t.tournaments.tournamentGuide.discord.description}
                </p>
                <a
                  href="https://discord.gg/Sz6u6Uv2Nr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-blue-600 rounded-lg font-semibold hover:bg-gray-100 transition-all transform hover:scale-105 shadow-lg"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
                  </svg>
                  {t.tournaments.tournamentGuide.discord.button}
                </a>
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}
