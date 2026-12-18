/** Only action metadata may cross the public activity stream boundary. */
export function publicActivity(data: { action?: unknown; kind?: unknown }) {
  if (data.action === 'contribution') return { action: 'contribution', kind: 'contribution' };
  const kind = ['number', 'coin', 'dice', 'choice'].includes(String(data.kind)) ? String(data.kind) : 'draw';
  return { action: 'draw', kind };
}
export function activityLabel(data: { action?: unknown; kind?: unknown }) {
  if (data.action === 'contribution') return 'Someone stirred the melon';
  switch (data.kind) {
    case 'number': return 'Someone generated a number';
    case 'coin': return 'Someone flipped a coin';
    case 'dice': return 'Someone rolled dice';
    case 'choice': return 'Someone picked from a private list';
    default: return 'Someone generated a result';
  }
}
