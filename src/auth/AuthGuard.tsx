import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@clerk/react';

type AuthGuardProps = {
  children: ReactNode;
  onUnauthenticated: () => void;
};

export function AuthGuard({ children, onUnauthenticated }: AuthGuardProps) {
  const { isLoaded, isSignedIn } = useAuth();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      onUnauthenticated();
    }
  }, [isLoaded, isSignedIn, onUnauthenticated]);

  if (!isLoaded) {
    return (
      <main className="auth-loading" aria-busy="true">
        <p>Checking your session...</p>
      </main>
    );
  }

  if (!isSignedIn) {
    return (
      <main className="auth-loading">
        <p>Sign in to access Atlas.</p>
      </main>
    );
  }

  return <>{children}</>;
}
