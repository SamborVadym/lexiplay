import type { Message } from '../types/i18n';

/** All text of the interface. The keys here are the reference: every other language has exactly the same ones. */
export const en = {
  'header.home': 'Lexiplay home',
  'header.themeToLight': 'Switch to the light theme',
  'header.themeToDark': 'Switch to the dark theme',
  'header.language': 'Language',

  'hero.badge': 'Games and tools for learning English',
  'hero.title': 'Learn English by playing',
  'hero.text':
    'Lexiplay is a developing platform for people who want to learn words and English in a playful, game-like way. Pick a game, play for a few minutes a day, and watch your vocabulary grow.',
  'hero.point1': 'Short rounds, a few minutes each',
  'hero.point2': 'New games added regularly',
  'hero.point3': 'Works on your phone and your computer',
  'hero.cta': 'Choose a game',

  'games.title': 'Games',
  'games.more': 'More games and tools are on the way.',
  'game.loading': 'Loading the game…',
  'game.back': '← All games',
  'notFound.title': 'Page not found',
  'notFound.text': 'That page does not exist. Pick a game on the home page.',
  'notFound.home': 'Go to the home page',
  'game.play': 'Play',

  'game.word-builder.title': 'Word Builder',
  'game.word-builder.description':
    'You get a big word. Build as many smaller words from its letters as you can before the time runs out.',
  'game.typing-speed-test.title': 'Typing Speed Test',
  'game.typing-speed-test.description':
    'Type English text as fast and as accurately as you can, and see your speed in words per minute.',

  'dialog.close': 'Close',

  'account.signIn': 'Sign in',
  'account.open': 'Your account ({email})',
  'account.title': 'Your account',
  'account.signedInAs': 'Signed in as {email}',
  'account.level': 'Your English level',
  'account.synced': 'Your level and interface language are saved to your account.',
  'account.signOut': 'Sign out',

  'auth.title.signIn': 'Sign in to Lexiplay',
  'auth.title.signUp': 'Create an account',
  'auth.intro': 'Your level, settings and progress are saved to your account and follow you to any device.',
  'auth.google': 'Continue with Google',
  'auth.or': 'or with email',
  'auth.email': 'Email',
  'auth.password': 'Password',
  'auth.submit.signIn': 'Sign in',
  'auth.submit.signUp': 'Create account',
  'auth.switch.toSignUp': 'No account yet? Create one',
  'auth.switch.toSignIn': 'Already have an account? Sign in',
  'auth.sent.title': 'Check your email',
  'auth.sent.text': 'We sent a confirmation link to',
  'auth.sent.step1': 'Open the email from Supabase Auth.',
  'auth.sent.step2': 'Click the confirmation link in it.',
  'auth.sent.step3': 'Lexiplay opens again, and you are signed in.',
  'auth.sent.spam': 'No email after a few minutes? Check the Spam folder, or send it again.',
  'auth.sent.resend': 'Send the email again',
  'auth.sent.resent': 'Sent again. Check your inbox.',
  'auth.sent.back': 'Back to sign in',
  'auth.landing.confirmed.title': 'Email confirmed',
  'auth.landing.confirmed.text': 'Welcome to Lexiplay! You are signed in, and your level and settings are saved to your account.',
  'auth.landing.expired.title': 'This link has expired',
  'auth.landing.expired.text':
    'Confirmation links work only once and only for a while. Sign in with your email and password: if the email still needs confirming, you can get a new link there.',
  'auth.landing.failed.title': 'The link did not work',
  'auth.landing.failed.text':
    'Something went wrong with the confirmation link. Sign in with your email and password: if the email still needs confirming, you can get a new link there.',
  'auth.landing.ok': 'Let’s play',
  'auth.landing.signIn': 'Sign in',
  'auth.error.invalidCredentials': 'Wrong email or password.',
  'auth.error.emailNotConfirmed': 'Confirm your email first: open the link we sent you.',
  'auth.error.userExists': 'An account with this email already exists. Sign in instead.',
  'auth.error.weakPassword': 'This password is too weak. Choose a longer one.',
  'auth.error.rateLimit': 'Too many attempts. Wait a few minutes and try again.',
  'auth.error.generic': 'Something went wrong. Check your connection and try again.',

  'level.beginner': 'Beginner (A1)',
  'level.elementary': 'Elementary (A2)',
  'level.pre-intermediate': 'Pre-intermediate (A2–B1)',
  'level.intermediate': 'Intermediate (B1)',
  'level.upper-intermediate': 'Upper-intermediate (B2)',
  'level.advanced': 'Advanced (C1–C2)',

  'footer.text': 'Lexiplay: practice English with fun.',
} as const satisfies Record<string, Message>;
