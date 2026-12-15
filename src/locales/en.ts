import type { Message } from '../types/i18n';

/** All text of the interface. The keys here are the reference: every other language has exactly the same ones. */
export const en = {
  'header.home': 'Lexiplay home',
  'header.themeToLight': 'Switch to the light theme',
  'header.themeToDark': 'Switch to the dark theme',
  'header.language': 'Language',

  'hero.badge': 'English practice for Ukrainian speakers',
  'hero.title': 'Learn English by playing',
  'hero.text':
    'Lexiplay is a developing platform for people who want to learn words and English in a playful, game-like way. Pick a game, play for a few minutes a day, and watch your vocabulary grow.',
  'hero.point1': 'Short rounds, a few minutes each',
  'hero.point2': 'Built with Ukrainian speakers in mind',
  'hero.point3': 'Works on your phone and your computer',
  'hero.cta': 'Choose a game',

  'games.title': 'Games',
  'games.more': 'More games and tools are on the way.',
  'game.loading': 'Loading the game…',
  'game.back': '← All games',
  'game.moving': 'This game is moving into Lexiplay. Until then, you can play it on its own site.',
  'game.openLegacy': 'Open the game',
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

  'footer.text': 'Lexiplay: practice English with fun.',
} as const satisfies Record<string, Message>;
