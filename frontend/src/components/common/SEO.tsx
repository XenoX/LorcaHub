import { Helmet } from 'react-helmet-async';
import { useLanguage } from '../../i18n/LanguageContext';

interface SEOProps {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: 'website' | 'article';
  keywords?: string[];
  noindex?: boolean;
}

export function SEO({
  title,
  description,
  path,
  image = '/lorcahub_logo.png',
  type = 'website',
  keywords = [],
  noindex = false
}: SEOProps) {
  const { language } = useLanguage();
  const baseUrl = 'https://lorcahub.com';

  // Remove any query parameters from path to create clean canonical URL
  const cleanPath = path.split('?')[0];
  const canonicalUrl = `${baseUrl}${cleanPath}`;
  const imageUrl = image.startsWith('http') ? image : `${baseUrl}${image}`;

  // Build full title
  const fullTitle = title.includes('LorcaHub') ? title : `${title} | LorcaHub`;

  // Default keywords for all pages
  const defaultKeywords = [
    'Disney Lorcana',
    'Lorcana TCG',
    'Trading Card Game',
    'Deck Builder',
    'Card Collection',
    'Disney',
  ];

  const allKeywords = [...defaultKeywords, ...keywords];

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <html lang={language} />
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={description} />
      {keywords.length > 0 && <meta name="keywords" content={allKeywords.join(', ')} />}
      <link rel="canonical" href={canonicalUrl} />

      {/* Robots */}
      {noindex && <meta name="robots" content="noindex, nofollow" />}

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:site_name" content="LorcaHub" />
      <meta property="og:locale" content={language === 'fr' ? 'fr_FR' : language === 'de' ? 'de_DE' : language === 'it' ? 'it_IT' : 'en_US'} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonicalUrl} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />
    </Helmet>
  );
}
