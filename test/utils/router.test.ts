import { routerBasename } from '../../src/utils/router';

it('turns the Vite base into a router basename', () => {
  expect(routerBasename('/')).toBe('');
  expect(routerBasename('/sokeeable/')).toBe('/sokeeable');
  expect(routerBasename('/sokeeable')).toBe('/sokeeable');
});
