import { FIRST_PATHS } from '../app-frame';

declare const __dirname: string;

const fs = jest.requireActual('fs') as {
  readdirSync: (path: string) => string[];
};

/** Route names of a group folder: `age.tsx` becomes `/age`; layouts and web twins are skipped. */
const routesOf = (group: string): string[] =>
  fs
    .readdirSync(`${__dirname}/../../app/${group}`)
    .filter((file) => file.endsWith('.tsx') && !file.startsWith('_') && !file.includes('.web.'))
    .map((file) => `/${file.replace('.tsx', '')}`);

describe('wide first paths', () => {
  // A step missing from this list renders its split layout inside the narrow phone column: on a
  // tablet the art takes the column and the form is cut off.
  it('lists every sign-in and onboarding step', () => {
    const steps = [...routesOf('(auth)'), ...routesOf('(onboarding)')];
    expect(steps.length).toBeGreaterThan(8);
    expect(steps.filter((path) => !FIRST_PATHS.includes(path))).toEqual([]);
  });
});
