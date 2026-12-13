// Stone dials and the gates they open. Dials must be stepped on in numbered
// order: the right dial lights and advances the sequence, a wrong dial
// resets the sequence (time lost, no heart lost). When every dial is lit,
// the stone gates on the exit corridor grind open.
export function dialAt(dials, x, y) {
  for (let i = 0; i < dials.length; i += 1) if (dials[i][0] === x && dials[i][1] === y) return i;
  return -1;
}

// Apply stepping on dial `index` to a sequence position; returns the new
// position plus whether it advanced, reset, or was already lit.
export function applyDialStep(index, position, total) {
  if (index < 0) return { position, kind: 'none' };
  if (index === position) {
    const next = position + 1;
    return { position: next, kind: next >= total ? 'opened' : 'advanced' };
  }
  if (index < position) return { position, kind: 'lit' };
  return { position: 0, kind: 'reset' };
}

export function gatesOpen(position, total) {
  return position >= total;
}

export function dialLabel(index) {
  return String(index + 1);
}
