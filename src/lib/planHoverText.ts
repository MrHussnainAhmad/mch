const PLAN_HOVER_TEXT: Record<string, string> = {
  'Pocket Realm': 'Best for 2 Players on Mobile, with little lag.',
  'Survival Grove': 'Best for Upto 3 players on Mobile with little lag.',
  'Seedling Starter': 'Best for 1 Player.',
  'Coal Core': 'Perfect for No Lag and 2 Players.',
  'Village Hub': 'Perfect for Upto 3 Players, Emulator x Mobile, Smooth Game.',
  'Redstone Plus': 'Enjoy No Lag upto 8+Players.',
  'Netherite Peak': 'Can Hold Peak Modes(on Request), No Lag, Players 4+',
};

export function getPlanHoverText(planName: string): string {
  return PLAN_HOVER_TEXT[planName] || '';
}

