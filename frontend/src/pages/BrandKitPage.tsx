import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';

export function BrandKitPage() {
  const { t } = useLanguage();
  const [copiedColor, setCopiedColor] = useState<string | null>(null);

  const copyToClipboard = (text: string, colorName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedColor(colorName);
    setTimeout(() => setCopiedColor(null), 2000);
  };

  const brandColors = {
    primary: [
      { name: 'Amber', hex: '#FFB800', light: '#FFD666', dark: '#CC9300' },
      { name: 'Amethyst', hex: '#9D5CD0', light: '#C599E8', dark: '#7C3FA6' },
      { name: 'Emerald', hex: '#00B050', light: '#66D991', dark: '#008C3E' },
      { name: 'Ruby', hex: '#E0115F', light: '#FF6BA0', dark: '#B30E4D' },
      { name: 'Sapphire', hex: '#0066CC', light: '#6699FF', dark: '#0052A3' },
      { name: 'Steel', hex: '#8C8C8C', light: '#B3B3B3', dark: '#666666' },
    ],
    ui: [
      { name: 'Background Dark', hex: '#030712' },
      { name: 'Background Gray', hex: '#111827' },
      { name: 'Border Gray', hex: '#374151' },
      { name: 'Text White', hex: '#FFFFFF' },
      { name: 'Text Gray', hex: '#9CA3AF' },
    ],
  };

  const logos = [
    { name: 'Logo Principal (SVG)', path: '/lorcahub_logo.svg', format: 'SVG', recommended: true },
    { name: 'Logo Gold (PNG)', path: '/lorcahub_gold_logo.png', format: 'PNG' },
    { name: 'Texte Gradient Ambre (SVG)', path: '/lorcahub_amber_text.svg', format: 'SVG', recommended: true },
    { name: 'Texte Gradient Ambre (PNG)', path: '/lorcahub_amber_text.png', format: 'PNG' },
    { name: 'Texte Gradient Ambre→Violet (SVG)', path: '/lorcahub_gradiant_text.svg', format: 'SVG' },
    { name: 'Texte Gradient Ambre→Violet (PNG)', path: '/lorcahub_gradiant_text.png', format: 'PNG' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900">
      <div className="container mx-auto max-w-7xl py-12">
        {/* Back to site link */}
        <div className="mb-8">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-amber-400 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            {t.brandKit?.backToSite || 'Retour au site'}
          </a>
        </div>

        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            {t.brandKit?.title || 'Kit de Communication'}
          </h1>
          <p className="text-gray-300 text-lg max-w-3xl mx-auto">
            {t.brandKit?.description || 'Ressources graphiques, logos et couleurs pour parler de LorcaHub sur votre site ou vos réseaux sociaux.'}
          </p>
        </div>

        {/* Logos Section */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
            <svg className="w-8 h-8 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {t.brandKit?.logos || 'Logos'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {logos.map((logo) => (
              <div key={logo.path} className="bg-gray-800 rounded-lg p-6 border-2 border-gray-700 hover:border-amber-500 transition-all">
                {logo.recommended && (
                  <div className="mb-3">
                    <span className="inline-block px-3 py-1 bg-amber-500 text-gray-900 text-xs font-bold rounded-full">
                      {t.brandKit?.recommended || 'Recommandé'}
                    </span>
                  </div>
                )}

                {/* Logo Preview */}
                <div className="bg-white rounded-lg p-4 mb-4 h-32 flex items-center justify-center">
                  <img src={logo.path} alt={logo.name} className="max-h-24 max-w-full object-contain" />
                </div>

                <h3 className="text-white font-semibold mb-2">{logo.name}</h3>
                <p className="text-gray-400 text-sm mb-4">{t.brandKit?.format || 'Format'}: {logo.format}</p>

                <a
                  href={logo.path}
                  download
                  className="block w-full text-center bg-amber-500 hover:bg-amber-600 text-gray-900 font-semibold py-2 px-4 rounded-lg transition-all"
                >
                  {t.brandKit?.download || 'Télécharger'}
                </a>
              </div>
            ))}
          </div>

          {/* Logo Usage Guidelines */}
          <div className="mt-8 bg-blue-900/20 border-2 border-blue-500/30 rounded-lg p-6">
            <h3 className="text-blue-300 font-semibold mb-3 flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {t.brandKit?.guidelines || 'Règles d\'utilisation'}
            </h3>
            <ul className="text-gray-300 text-sm space-y-2">
              <li>✓ {t.brandKit?.rule1 || 'Utilisez le logo SVG pour une qualité optimale sur tous supports'}</li>
              <li>✓ {t.brandKit?.rule2 || 'Conservez les proportions du logo sans le déformer'}</li>
              <li>✓ {t.brandKit?.rule3 || 'Assurez un contraste suffisant avec l\'arrière-plan'}</li>
              <li>✗ {t.brandKit?.rule4 || 'Ne modifiez pas les couleurs du logo'}</li>
              <li>✗ {t.brandKit?.rule5 || 'N\'ajoutez pas d\'effets (ombres, contours, etc.)'}</li>
            </ul>
          </div>
        </section>

        {/* Colors Section */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
            <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
            </svg>
            {t.brandKit?.colors || 'Palette de Couleurs'}
          </h2>

          {/* Lorcana Ink Colors */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold text-white mb-4">
              {t.brandKit?.lorcanaColors || 'Couleurs Lorcana (Encres)'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {brandColors.primary.map((color) => (
                <div key={color.name} className="bg-gray-800 rounded-lg p-6 border-2 border-gray-700">
                  <h4 className="text-white font-semibold mb-4">{color.name}</h4>

                  {/* Main Color */}
                  <div className="space-y-3">
                    <div
                      className="h-20 rounded-lg cursor-pointer hover:scale-105 transition-transform"
                      style={{ backgroundColor: color.hex }}
                      onClick={() => copyToClipboard(color.hex, `${color.name}-main`)}
                      title={t.brandKit?.clickToCopy || 'Cliquer pour copier'}
                    />
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">Main</span>
                      <code
                        className="text-white bg-gray-700 px-2 py-1 rounded cursor-pointer hover:bg-gray-600"
                        onClick={() => copyToClipboard(color.hex, `${color.name}-main`)}
                      >
                        {color.hex}
                        {copiedColor === `${color.name}-main` && (
                          <span className="ml-2 text-green-400">✓</span>
                        )}
                      </code>
                    </div>

                    {/* Light Variant */}
                    <div
                      className="h-12 rounded-lg cursor-pointer hover:scale-105 transition-transform"
                      style={{ backgroundColor: color.light }}
                      onClick={() => copyToClipboard(color.light, `${color.name}-light`)}
                      title={t.brandKit?.clickToCopy || 'Cliquer pour copier'}
                    />
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">Light</span>
                      <code
                        className="text-white bg-gray-700 px-2 py-1 rounded cursor-pointer hover:bg-gray-600"
                        onClick={() => copyToClipboard(color.light, `${color.name}-light`)}
                      >
                        {color.light}
                        {copiedColor === `${color.name}-light` && (
                          <span className="ml-2 text-green-400">✓</span>
                        )}
                      </code>
                    </div>

                    {/* Dark Variant */}
                    <div
                      className="h-12 rounded-lg cursor-pointer hover:scale-105 transition-transform"
                      style={{ backgroundColor: color.dark }}
                      onClick={() => copyToClipboard(color.dark, `${color.name}-dark`)}
                      title={t.brandKit?.clickToCopy || 'Cliquer pour copier'}
                    />
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">Dark</span>
                      <code
                        className="text-white bg-gray-700 px-2 py-1 rounded cursor-pointer hover:bg-gray-600"
                        onClick={() => copyToClipboard(color.dark, `${color.name}-dark`)}
                      >
                        {color.dark}
                        {copiedColor === `${color.name}-dark` && (
                          <span className="ml-2 text-green-400">✓</span>
                        )}
                      </code>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* UI Colors */}
          <div>
            <h3 className="text-xl font-semibold text-white mb-4">
              {t.brandKit?.uiColors || 'Couleurs Interface'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {brandColors.ui.map((color) => (
                <div
                  key={color.name}
                  className="bg-gray-800 rounded-lg p-4 border-2 border-gray-700 cursor-pointer hover:border-purple-500 transition-all"
                  onClick={() => copyToClipboard(color.hex, color.name)}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="w-16 h-16 rounded-lg border-2 border-gray-600"
                      style={{ backgroundColor: color.hex }}
                    />
                    <div className="flex-1">
                      <h4 className="text-white font-medium mb-1">{color.name}</h4>
                      <code className="text-sm text-gray-400">
                        {color.hex}
                        {copiedColor === color.name && (
                          <span className="ml-2 text-green-400">✓</span>
                        )}
                      </code>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Typography Section */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
            <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            {t.brandKit?.typography || 'Typographie'}
          </h2>

          <div className="space-y-6">
            {/* Site Name Writing */}
            <div className="bg-gray-800 rounded-lg p-8 border-2 border-gray-700">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {t.brandKit?.siteName || 'Nom du Site'}
              </h3>

              <div className="space-y-4">
                <div className="bg-gray-900 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <span className="text-green-400 font-bold mr-2">✓</span>
                      <span className="text-white font-semibold">{t.brandKit?.correctWriting || 'Écriture correcte'}</span>
                    </div>
                  </div>
                  <div className="text-5xl font-bold text-white mb-4">
                    LorcaHub
                  </div>
                  <p className="text-gray-400 text-sm">
                    {t.brandKit?.nameRule1 || 'Majuscule au "L" et au "H", pas d\'espace, pas de tiret'}
                  </p>
                </div>

                <div className="bg-gray-900 rounded-lg p-6 border-2 border-red-500/30">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <span className="text-red-400 font-bold mr-2">✗</span>
                      <span className="text-white font-semibold">{t.brandKit?.incorrectWriting || 'Écriture incorrecte'}</span>
                    </div>
                  </div>
                  <div className="space-y-2 text-gray-500 line-through">
                    <div className="text-2xl">Lorcahub</div>
                    <div className="text-2xl">LorcaHUB</div>
                    <div className="text-2xl">lorcahub</div>
                    <div className="text-2xl">Lorca Hub</div>
                    <div className="text-2xl">Lorca-Hub</div>
                  </div>
                </div>

                {/* Amber Gradient CSS */}
                <div className="bg-gray-900 rounded-lg p-6 border-2 border-amber-500/30">
                  <h4 className="text-amber-300 font-semibold mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                    </svg>
                    Gradient Ambre (Header)
                  </h4>
                  <div className="mb-4">
                    <div className="text-5xl md:text-6xl font-bold">
                      <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
                        LorcaHub
                      </span>
                    </div>
                  </div>
                  <div className="bg-gray-950 rounded p-4 overflow-x-auto">
                    <code className="text-sm text-green-400 whitespace-pre">
{`.amber-gradient-text {
  background: linear-gradient(to right, #FCD34D, #FACC15, #F59E0B);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  color: transparent;
}

/* Tailwind classes */
className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent"`}
                    </code>
                  </div>
                </div>

                {/* Multi-color Gradient CSS */}
                <div className="bg-gray-900 rounded-lg p-6 border-2 border-purple-500/30">
                  <h4 className="text-purple-300 font-semibold mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                    </svg>
                    {t.brandKit?.gradient || 'Gradient Ambre→Violet (Page d\'accueil)'}
                  </h4>
                  <div className="mb-4">
                    <div className="text-5xl md:text-6xl font-bold">
                      <span className="bg-gradient-to-r from-amber-400 via-purple-500 to-pink-500 bg-clip-text text-transparent">
                        LorcaHub
                      </span>
                    </div>
                  </div>
                  <div className="bg-gray-950 rounded p-4 overflow-x-auto">
                    <code className="text-sm text-green-400 whitespace-pre">
{`.gradient-text {
  background: linear-gradient(to right, #FBBF24, #A855F7, #EC4899);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  color: transparent;
}

/* Tailwind classes */
className="bg-gradient-to-r from-amber-400 via-purple-500 to-pink-500 bg-clip-text text-transparent"`}
                    </code>
                  </div>
                </div>
              </div>
            </div>

            {/* Font Stack */}
            <div className="bg-gray-800 rounded-lg p-8 border-2 border-gray-700">
              <div className="space-y-6">
                <div>
                  <h3 className="text-white font-semibold mb-3">{t.brandKit?.primaryFont || 'Police Principale'}</h3>
                  <div className="text-5xl font-bold text-white mb-2">
                    System UI Font Stack
                  </div>
                  <code className="text-sm text-gray-400">
                    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
                  </code>
                </div>

                <div className="pt-6 border-t border-gray-700">
                  <p className="text-gray-300 mb-2">{t.brandKit?.fontDescription || 'Nous utilisons la police système par défaut pour garantir des performances optimales et une cohérence avec l\'OS de l\'utilisateur.'}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section className="bg-gradient-to-r from-purple-900/30 to-blue-900/30 rounded-lg p-8 border-2 border-purple-500/30">
          <h2 className="text-2xl font-bold text-white mb-4">
            {t.brandKit?.contact || 'Questions ?'}
          </h2>
          <p className="text-gray-300 mb-6">
            {t.brandKit?.contactDescription || 'Pour toute question concernant l\'utilisation de nos ressources ou pour des demandes particulières, n\'hésitez pas à nous contacter.'}
          </p>
          <a
            href="https://discord.gg/Sz6u6Uv2Nr"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-all"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
            </svg>
            {t.brandKit?.joinDiscord || 'Rejoindre le Discord'}
          </a>
        </section>
      </div>
    </div>
  );
}
