import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ThemeProvider, useTheme } from './components/shared/ThemeProvider';
import { TooltipProvider } from './components/ui/tooltip';
import { Navbar } from './components/shared/Navbar';
import { Footer } from './components/shared/Footer';
import { RouteSeoHead } from './components/shared/RouteSeoHead';
import { WhitelistRequestDialog } from './components/shared/WhitelistRequestDialog';
import { HomePage } from './pages/HomePage';
import { DocsPage } from './pages/DocsPage';
import { BlogPage } from './pages/BlogPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { AdminPage } from './pages/AdminPage';
import { NotFoundPage } from './pages/NotFoundPage';

function AppShellInner() {
  const { theme } = useTheme();
  const location = useLocation();
  const [whitelistOpen, setWhitelistOpen] = useState(false);
  const openWhitelist = () => setWhitelistOpen(true);

  const isAdminRoute = location.pathname.startsWith('/my-admin-deployos');

  if (isAdminRoute) {
    return (
      <>
        <RouteSeoHead />
        <Routes>
          <Route path="/my-admin-deployos" element={<AdminPage />} />
          <Route path="/my-admin-deployos/*" element={<AdminPage />} />
        </Routes>
        <Toaster position="bottom-right" theme={theme} richColors />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 dark:bg-[#090D16] dark:text-slate-100">
      <RouteSeoHead />
      <Navbar onRequestAccess={openWhitelist} />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage onRequestAccess={openWhitelist} />} />
          <Route path="/docs" element={<Navigate to="/docs/overview-positioning" replace />} />
          <Route path="/docs/mcp" element={<Navigate to="/docs/mcp-16-tool-reference" replace />} />
          <Route path="/docs/:slug" element={<DocsPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>
      <Footer onRequestAccess={openWhitelist} />
      <WhitelistRequestDialog open={whitelistOpen} onOpenChange={setWhitelistOpen} />
      <Toaster position="bottom-right" theme={theme} richColors />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <TooltipProvider>
        <BrowserRouter>
          <AppShellInner />
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  );
}
