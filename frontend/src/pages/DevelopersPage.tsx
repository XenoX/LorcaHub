import { useState, useEffect } from 'react';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { setService } from '../services/setService';
import { Code, Trophy, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function DevelopersPage() {
  const { t, language } = useLanguage();
  const [sets, setSets] = useState<Array<{ setCode: string; name: string }>>([]);

  useEffect(() => {
    setService.getAllSets(language).then(data => {
      const sorted = [...data]
        .sort((a, b) => {
          const aNum = parseInt(a.setCode);
          const bNum = parseInt(b.setCode);
          const aIsNum = !isNaN(aNum);
          const bIsNum = !isNaN(bNum);
          if (aIsNum && bIsNum) return aNum - bNum;
          if (aIsNum) return -1;
          if (bIsNum) return 1;
          return a.setCode.localeCompare(b.setCode);
        });
      setSets(sorted.map(s => ({ setCode: s.setCode, name: s.name })));
    });
  }, [language]);

  return (
    <>
      <SEO
        title={t.seo.developers?.title || 'Developers'}
        description={t.seo.developers?.description || ''}
        path="/developers"
        keywords={t.seo.developers?.keywords}
      />
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-1">
          <div className="container mx-auto max-w-4xl py-12 px-4">
            {/* Back link */}
            <div className="mb-8">
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-gray-400 hover:text-amber-400 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                {t.developers.backToHome || 'Back to home'}
              </Link>
            </div>

            <h1 className="text-3xl font-bold text-white mb-2">{t.developers.title}</h1>
            <p className="text-gray-400 mb-10">{t.developers.description}</p>

            {/* Section 1: Deck Import */}
            <section className="mb-12">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-purple-900/50 flex items-center justify-center">
                  <Code className="w-5 h-5 text-purple-400" />
                </div>
                <h2 className="text-xl font-semibold text-white">{t.developers.deckImport.title}</h2>
              </div>

              <div className="space-y-4 text-gray-300 text-sm">
                <p>{t.developers.deckImport.urlFormat}</p>

                <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                  <code className="text-amber-300">https://lorcahub.com/decks/import?data=<span className="text-purple-400">{'{base64}'}</span>&name=<span className="text-purple-400">{'{name}'}</span></code>
                </div>

                <p>{t.developers.deckImport.cardLineFormat}</p>

                <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                  <div className="text-gray-400 mb-2">{`// ${t.developers.deckImport.cardLineExample || 'Card line format'}`}</div>
                  <div className="text-green-400">2 Mickey Mouse - Brave Little Tailor (1-1)</div>
                  <div className="text-green-400">4 Smash (1-2)</div>
                  <div className="text-green-400">3 Elsa - Snow Queen (Q1-1)</div>
                  <div className="text-green-400">1 Simba - Fighting Prince (Q2-3)</div>
                </div>

                <p>{t.developers.deckImport.setCodeExplanation}</p>

                {/* Set code reference table */}
                <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-700 text-gray-400">
                        <th className="px-4 py-2 text-left font-medium">{t.developers.deckImport.setCodeColumn}</th>
                        <th className="px-4 py-2 text-left font-medium">{t.developers.deckImport.setNameColumn}</th>
                      </tr>
                    </thead>
                    <tbody className="text-gray-300">
                      {sets.map(set => (
                        <tr key={set.setCode} className="border-b border-gray-700/50 hover:bg-gray-700/30">
                          <td className="px-4 py-1.5 font-mono text-amber-300">{set.setCode}</td>
                          <td className="px-4 py-1.5">{set.name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p>{t.developers.deckImport.base64Encoding}</p>

                <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                  <div className="text-gray-400 mb-2">// JavaScript</div>
                  <div><span className="text-blue-400">const</span> <span className="text-white">deckList</span> = <span className="text-green-400">`2 Mickey Mouse - Brave Little Tailor (1-1)\n4 Smash (1-2)`</span>;</div>
                  <div><span className="text-blue-400">const</span> <span className="text-white">base64</span> = <span className="text-yellow-300">btoa</span>(<span className="text-yellow-300">unescape</span>(<span className="text-yellow-300">encodeURIComponent</span>(<span className="text-white">deckList</span>)));</div>
                  <div><span className="text-blue-400">const</span> <span className="text-white">url</span> = <span className="text-green-400">`https://lorcahub.com/decks/import?data=</span><span className="text-purple-400">${'{base64}'}</span><span className="text-green-400">`</span>;</div>
                </div>

                <p>{t.developers.deckImport.optionalName}</p>

                <p>{t.developers.deckImport.buttonExample}</p>

                <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                  <div className="text-gray-400 mb-2">{'<!-- HTML -->'}</div>
                  <div>
                    <span className="text-blue-400">{'<'}</span>
                    <span className="text-red-400">a</span>
                    {' '}<span className="text-purple-400">href</span>=<span className="text-green-400">"https://lorcahub.com/decks/import?data=..."</span>
                    {' '}<span className="text-purple-400">target</span>=<span className="text-green-400">"_blank"</span>
                    <span className="text-blue-400">{'>'}</span>
                  </div>
                  <div className="pl-4 text-white">Import on LorcaHub</div>
                  <div>
                    <span className="text-blue-400">{'</'}</span>
                    <span className="text-red-400">a</span>
                    <span className="text-blue-400">{'>'}</span>
                  </div>
                </div>

                {/* Full example */}
                <h3 className="text-base font-semibold text-white mt-6">{t.developers.deckImport.fullExampleTitle}</h3>

                <p>{t.developers.deckImport.fullExampleDeckList}</p>

                <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                  <div className="text-green-400">4 Ariel - On Human Legs (1-1)</div>
                  <div className="text-green-400">4 Hades - King of Olympus (1-5)</div>
                  <div className="text-green-400">4 Mickey Mouse - True Friend (1-12)</div>
                  <div className="text-green-400">3 Rapunzel - Gifted with Healing (1-18)</div>
                  <div className="text-green-400">2 Anna - Ensnared Sister (Q1-1)</div>
                  <div className="text-green-400">3 Captain Hook - Devious Duelist (Q1-3)</div>
                </div>

                <p>{t.developers.deckImport.fullExampleBase64}</p>

                <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 font-mono text-xs overflow-x-auto break-all">
                  <code className="text-amber-300">NCBBcmllbCAtIE9uIEh1bWFuIExlZ3MgKDEtMSkKNCBIYWRlcyAtIEtpbmcgb2YgT2x5bXB1cyAoMS01KQo0IE1pY2tleSBNb3VzZSAtIFRydWUgRnJpZW5kICgxLTEyKQozIFJhcHVuemVsIC0gR2lmdGVkIHdpdGggSGVhbGluZyAoMS0xOCkKMiBBbm5hIC0gRW5zbmFyZWQgU2lzdGVyIChRMS0xKQozIENhcHRhaW4gSG9vayAtIERldmlvdXMgRHVlbGlzdCAoUTEtMyk=</code>
                </div>

                <p>{t.developers.deckImport.fullExampleUrl}</p>

                <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 font-mono text-xs overflow-x-auto break-all">
                  <code className="text-amber-300">https://lorcahub.com/decks/import?data=NCBBcmllbCAtIE9uIEh1bWFuIExlZ3MgKDEtMSkKNCBIYWRlcyAtIEtpbmcgb2YgT2x5bXB1cyAoMS01KQo0IE1pY2tleSBNb3VzZSAtIFRydWUgRnJpZW5kICgxLTEyKQozIFJhcHVuemVsIC0gR2lmdGVkIHdpdGggSGVhbGluZyAoMS0xOCkKMiBBbm5hIC0gRW5zbmFyZWQgU2lzdGVyIChRMS0xKQozIENhcHRhaW4gSG9vayAtIERldmlvdXMgRHVlbGlzdCAoUTEtMyk=&name=My%20Example%20Deck</code>
                </div>

                <a
                  href="/decks/import?data=NCBBcmllbCAtIE9uIEh1bWFuIExlZ3MgKDEtMSkKNCBIYWRlcyAtIEtpbmcgb2YgT2x5bXB1cyAoMS01KQo0IE1pY2tleSBNb3VzZSAtIFRydWUgRnJpZW5kICgxLTEyKQozIFJhcHVuemVsIC0gR2lmdGVkIHdpdGggSGVhbGluZyAoMS0xOCkKMiBBbm5hIC0gRW5zbmFyZWQgU2lzdGVyIChRMS0xKQozIENhcHRhaW4gSG9vayAtIERldmlvdXMgRHVlbGlzdCAoUTEtMyk=&name=My%20Example%20Deck"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition"
                >
                  {t.developers.deckImport.tryExample}
                </a>

                <div className="bg-amber-900/20 border border-amber-700 rounded-lg p-3 text-amber-300 text-xs">
                  {t.developers.deckImport.requiresLogin}
                </div>
              </div>
            </section>

            {/* Section 2: Tournament JSON API */}
            <section className="mb-12">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-amber-900/50 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-amber-400" />
                </div>
                <h2 className="text-xl font-semibold text-white">{t.developers.tournamentApi.title}</h2>
              </div>

              <div className="space-y-4 text-gray-300 text-sm">
                <p>{t.developers.tournamentApi.howItWorks}</p>

                <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 font-mono text-xs overflow-x-auto">
                  <div className="text-gray-400 mb-2">{`// ${t.developers.tournamentApi.exampleLabel || 'Example'}`}</div>
                  <code className="text-amber-300">https://lorcahub.com/api/tournaments/abc123/my-tournament<span className="text-green-400">.json</span></code>
                </div>

                <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-3 text-blue-300 text-xs">
                  {t.developers.tournamentApi.note}
                </div>
              </div>
            </section>
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
}
