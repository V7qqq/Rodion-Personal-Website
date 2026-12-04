import { Route, Routes } from 'react-router';
import { LanguageLayout } from './shell/language-layout';
import { RootRedirect } from './shell/root-redirect';
import { HomePage } from './pages/home';
import { EducationPage } from './pages/education';
import { TeachingPage } from './pages/teaching';
import { CodePage } from './pages/code';
import { MusicPage } from './pages/music';
import { FuturePage } from './pages/future';
import { ContactPage } from './pages/contact';
import { NotFoundPage } from './pages/not-found';
import { AuthPage } from './pages/auth-page';
import { ShirtsPage } from './pages/shirts';
import { AuthProvider } from './auth/auth';

/** Sitemap from docs/design/architecture.md §2: the language is the first path segment. Accounts: DEC-41. */
export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/:lang" element={<LanguageLayout />}>
          <Route index element={<HomePage />} />
          <Route path="education" element={<EducationPage />} />
          <Route path="teaching" element={<TeachingPage />} />
          <Route path="code" element={<CodePage />} />
          <Route path="music" element={<MusicPage />} />
          <Route path="future" element={<FuturePage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="shirts" element={<ShirtsPage />} />
          <Route path="login" element={<AuthPage mode="login" />} />
          <Route path="register" element={<AuthPage mode="register" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
