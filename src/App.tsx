import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@clerk/react';
import './App.css';
import { logoutBackendSession } from './lib/atlasApi';
import { AuthGuard } from './auth/AuthGuard';
import { SignInPage } from './auth/SignInPage';
import { CalendarPage } from './components/page/CalendarPage';
import { LandingPage } from './components/page/LandingPage';

type PublicView = 'landing' | 'signIn' | 'signUp';

function App() {
  const { isLoaded, isSignedIn } = useAuth();
  const [publicView, setPublicView] = useState<PublicView>('landing');
  const wasSignedIn = useRef(false);

  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      wasSignedIn.current = true;
      return;
    }
    if (wasSignedIn.current) {
      wasSignedIn.current = false;
      void logoutBackendSession().catch(() => undefined);
    }
  }, [isLoaded, isSignedIn]);

  if (!isLoaded) {
    return (
      <main className="auth-loading" aria-busy="true">
        <p>Loading Atlas...</p>
      </main>
    );
  }

  if (isSignedIn) {
    return (
      <AuthGuard
        onUnauthenticated={() => {
          setPublicView('landing');
        }}
      >
        <CalendarPage />
      </AuthGuard>
    );
  }

  if (publicView === 'signIn' || publicView === 'signUp') {
    return (
      <SignInPage
        mode={publicView === 'signUp' ? 'signUp' : 'signIn'}
        onBack={() => {
          setPublicView('landing');
        }}
      />
    );
  }

  return (
    <LandingPage
      onSignIn={() => {
        setPublicView('signIn');
      }}
      onSignUp={() => {
        setPublicView('signUp');
      }}
    />
  );
}

export default App;
