import { SignIn, SignUp } from '@clerk/react';

type AuthMode = 'signIn' | 'signUp';

type SignInPageProps = {
  mode: AuthMode;
  onBack: () => void;
};

const clerkAppearance = {
  elements: {
    rootBox: 'auth-clerk-root',
    cardBox: 'auth-clerk-card-box',
    card: 'auth-clerk-card',
    header: 'auth-clerk-header',
    formButtonPrimary: 'auth-clerk-primary-btn',
    socialButtonsBlockButton: 'auth-clerk-social-btn',
    formFieldInput: 'auth-clerk-input',
    footerActionLink: 'auth-clerk-footer-link',
    footerAction: 'auth-clerk-footer-action',
  },
};

const signInAppearance = {
  elements: {
    ...clerkAppearance.elements,
    footerAction: 'auth-clerk-footer-action auth-clerk-sign-in-footer-action',
  },
};

const valuePoints = [
  {
    label: 'One clear calendar',
    detail: 'See assignments and tests in Day, Week, Month, and Year views.',
  },
  {
    label: 'Reminders you choose',
    detail: 'Save the exact date and time you want to be reminded.',
  },
  {
    label: 'Private to you',
    detail: 'Your schoolwork stays in your own account.',
  },
];

export function SignInPage({ mode, onBack }: SignInPageProps) {
  const isSignIn = mode === 'signIn';

  return (
    <main className="auth-page">
      <div className="auth-page-shell">
        <header className="auth-page-header">
          <button type="button" className="auth-back-btn" onClick={onBack}>
            <svg className="auth-back-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M10 3 5 8l5 5" />
            </svg>
            <span>Back to home</span>
          </button>
          <div className="brand auth-brand" aria-label="Atlas">
            <span className="brand-mark" aria-hidden="true">
              *
            </span>
            <span>Atlas</span>
          </div>
        </header>

        <div className="auth-layout">
          <section className="auth-intro" aria-labelledby="auth-heading">
            <p className="auth-kicker">Your study calendar</p>
            <h1 id="auth-heading">{isSignIn ? 'Welcome back.' : 'Make room for what’s next.'}</h1>
            <p className="auth-page-copy">
              {isSignIn
                ? 'Sign in to pick up where you left off — your schedule, your colors, your reminders.'
                : 'Create an Atlas account to keep assignments, tests, and reminder times in one familiar calendar.'}
            </p>

            <ul className="auth-value-list" aria-label="What you get with Atlas">
              {valuePoints.map((point) => (
                <li className="auth-value-item" key={point.label}>
                  <span className="auth-value-marker" aria-hidden="true" />
                  <div>
                    <p className="auth-value-label">{point.label}</p>
                    <p className="auth-value-detail">{point.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="auth-panel" aria-label={isSignIn ? 'Sign in form' : 'Sign up form'}>
            <div className="auth-panel-inner">
              <div className="auth-panel-head">
                <p className="auth-panel-kicker">{isSignIn ? 'Sign in' : 'Get started'}</p>
                <h2 className="auth-panel-title">
                  {isSignIn ? 'Sign in to Atlas' : 'Create your Atlas account'}
                </h2>
                <p className="auth-panel-copy">
                  {isSignIn
                    ? 'Use your account details below.'
                    : 'It only takes a moment to set up.'}
                </p>
              </div>

              <div className="auth-clerk-wrap">
                {isSignIn ? (
                  <SignIn appearance={signInAppearance} routing="hash" signUpUrl="#/sign-up" />
                ) : (
                  <SignUp appearance={clerkAppearance} routing="hash" signInUrl="#/sign-in" />
                )}
              </div>

              <p className="auth-panel-note">
                {isSignIn ? (
                  <>
                    New to Atlas?{' '}
                    <a className="auth-inline-link" href="#/sign-up">
                      Create an account
                    </a>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <a className="auth-inline-link" href="#/sign-in">
                      Sign in
                    </a>
                  </>
                )}
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
