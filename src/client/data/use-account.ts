import { useState } from 'react';

import type { Account, Tool } from '../../shared/types.ts';

/** The accounts of a tool that can be used, and the one that was chosen, or else the usual one. */
export function useAccount(accounts: Account[], tool: Tool | undefined) {
  const [chosen, setAccount] = useState('');
  const ready = accounts.filter((one) => one.isReady && one.tool === tool);
  const account = (ready.find(({ id }) => id === chosen) ?? ready[0])?.id;
  return { ready, account, setAccount };
}
