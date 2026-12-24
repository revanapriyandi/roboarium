// The made-up work of the demo. Names and files belong to nobody.
export interface Move {
  tool: string;
  input: Record<string, unknown>;
  /** Seconds. */
  takes: number;
  output?: string;
  failed?: boolean;
}

const edit = (file: string, takes = 5): Move => ({
  tool: 'Edit',
  input: { file_path: file },
  takes,
});
const read = (file: string): Move => ({ tool: 'Read', input: { file_path: file }, takes: 4 });
const run = (command: string, takes: number, output = '', failed = false): Move => ({
  tool: 'Bash',
  input: { command },
  takes,
  output,
  failed,
});
const look = (pattern: string): Move => ({ tool: 'Grep', input: { pattern }, takes: 3 });

export interface Part {
  id: string;
  name: string;
  /** Set up by its user, and not one of the usual helpers. */
  role?: string;
  brief: string;
  todos: string[];
  moves: Move[];
}

const PASS = ' ✓ 24 passed (6.1s)\n  Tests  24 passed (24)';
const FAIL = ' ✗ keeps the cart after a reload\n  Tests  1 failed | 23 passed (24)';

export const HELPERS: Part[] = [
  {
    id: 'a1cart',
    name: 'cart-api',
    brief: 'Store the cart on the server, so it survives a reload.',
    todos: ['Read the current cart', 'Add the table', 'Write the endpoints', 'Test them'],
    moves: [
      read('src/cart/store.ts'),
      look('useCart'),
      edit('src/cart/store.ts', 7),
      edit('src/api/cart.ts', 6),
      run('npx vitest run cart.test.ts', 8, PASS),
      edit('db/schema.sql', 4),
      run('npm run db:migrate', 5, 'Applied 1 migration'),
    ],
  },
  {
    id: 'a2view',
    name: 'cart-page',
    brief: 'Build the new cart page from the design.',
    todos: ['Layout', 'Quantity buttons', 'Empty cart', 'Phone view'],
    moves: [
      edit('src/cart/CartPage.tsx', 8),
      edit('src/cart/store.ts', 5),
      { tool: 'mcp__browser__screenshot', input: {}, takes: 6 },
      edit('src/cart/cart.css', 4),
      read('docs/design.md'),
      run('npx tsc --noEmit', 6),
      edit('src/cart/QuantityButton.tsx', 5),
    ],
  },
  {
    id: 'a3test',
    name: 'checkout-tests',
    role: 'test-lead',
    brief: 'Cover the whole checkout with browser tests.',
    todos: ['Happy path', 'Reload keeps the cart', 'Declined card'],
    moves: [
      run('npx playwright test checkout.spec.ts', 9, FAIL, true),
      edit('tests/checkout.spec.ts', 5),
      run('npx playwright test checkout.spec.ts', 9, FAIL, true),
      read('src/cart/store.ts'),
    ],
  },
  {
    id: 'a4docs',
    name: 'docs',
    brief: 'Describe the new checkout for the support team.',
    todos: ['Outline', 'Pictures', 'Questions and answers'],
    moves: [
      { tool: 'WebFetch', input: { url: 'https://example.com/style-guide' }, takes: 6 },
      edit('docs/checkout.md', 9),
      read('README.md'),
      edit('README.md', 5),
    ],
  },
];

export const FORECAST: Part = {
  id: 'b1rain',
  name: 'Rain radar',
  brief: 'Show the rain of the next hour on the map.',
  todos: ['Load the radar pictures', 'Draw them on the map', 'Test it'],
  moves: [
    edit('src/radar/load.ts', 6),
    run('npm run build', 6),
    edit('src/map/layer.ts', 7),
    run('npx vitest run radar.test.ts', 6, PASS),
    look('drawLayer'),
  ],
};

export const QUESTION = {
  question: 'Should guests keep their cart for 7 or 30 days?',
  header: 'Cart',
  options: [{ label: '7 days' }, { label: '30 days' }],
  multiSelect: false,
};

export const PERMIT = { tool: 'Bash', input: { command: 'git push origin new-checkout' } };
