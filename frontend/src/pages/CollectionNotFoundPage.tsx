import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { useLanguage } from '@/i18n/LanguageContext';

export function CollectionNotFoundPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      <Header />

      <div className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto text-center">
          {/* Sad Disney character emoji/icon */}
          <div className="mb-8">
            <div className="text-9xl mb-4">
              😢
            </div>
            <div className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-4">
              {t.collection?.notFoundTitle || 'Collection Not Found'}
            </div>
          </div>

          {/* Error message */}
          <div className="bg-gray-800 rounded-xl p-8 border border-gray-700 mb-8">
            <p className="text-xl text-gray-300 mb-4">
              {t.collection?.notFoundMessage ||
                'This collection is either private or doesn\'t exist.'}
            </p>
            <p className="text-gray-400">
              {t.collection?.notFoundDescription ||
                'The owner of this collection has not made it public, or the link may be incorrect.'}
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate('/')}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition"
            >
              {t.collection?.goHome || 'Go Home'}
            </button>
            <button
              onClick={() => navigate('/collection')}
              className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold transition"
            >
              {t.collection?.viewMyCollection || 'View My Collection'}
            </button>
          </div>

          {/* Additional info */}
          <div className="mt-12 bg-purple-900 bg-opacity-20 border border-purple-600 rounded-lg p-6">
            <h3 className="text-lg font-bold text-purple-300 mb-3">
              {t.collection?.wantToShareTitle || 'Want to share your collection?'}
            </h3>
            <p className="text-sm text-purple-200 mb-4">
              {t.collection?.wantToShareDescription ||
                'Make your collection public in your collection settings and share the link with your friends!'}
            </p>
            <button
              onClick={() => navigate('/collection')}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition text-sm"
            >
              {t.collection?.manageMyCollection || 'Manage My Collection'}
            </button>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
