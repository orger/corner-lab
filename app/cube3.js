/** Exact 3×3 sticker permutations. Faces are row-major viewed from outside.
 * Home colours match the 2×2/5×5 trainers: yellow U, white D, green F, red R.
 * Slice turns use M like L, E like D, and S like F. All operations return
 * fresh arrays and preserve labelled sticker identities, not only colours.
 */
export const FACES = Object.freeze(['U', 'R', 'F', 'D', 'L', 'B']);
export const AUFS = Object.freeze(['', 'U', 'U2', "U'"]);
const NORMALS = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
const geometry = [];
for (const face of FACES) for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
  const a = col - 1, b = 1 - row;
  const position = { U: [a, 1, -b], R: [1, b, -a], F: [a, b, 1], D: [a, -1, b], L: [-1, b, a], B: [-a, b, -1] }[face];
  geometry.push(Object.freeze({ face, row, col, position: Object.freeze(position), normal: Object.freeze([...NORMALS[face]]) }));
}
export const STICKER_GEOMETRY = Object.freeze(geometry);
const key = (position, normal) => `${position}/${normal}`;
const index = new Map(geometry.map((sticker, i) => [key(sticker.position, sticker.normal), i]));
const SPECS = {
  U: [1, 1, -1], D: [1, -1, 1], R: [0, 1, -1], L: [0, -1, 1], F: [2, 1, -1], B: [2, -1, 1],
  M: [0, 0, 1], E: [1, 0, 1], S: [2, 0, -1], x: [0, 0, -1], y: [1, 0, -1], z: [2, 0, -1],
};
function rotate([x, y, z], axis, sign) {
  return axis === 0 ? [x, -sign * z, sign * y] : axis === 1 ? [sign * z, y, -sign * x] : [-sign * y, sign * x, z];
}
const permutationKey = ({ face, width, turns }) => `${face}/${width}/${turns}`;
const permutations = new Map();
for (const [face, [axis, side, sign]] of Object.entries(SPECS)) {
  for (const width of /[MES]/.test(face) ? [0] : side ? [1, 2, 3] : [3]) {
    const quarter = geometry.map((sticker, i) => {
      const selected = width === 0 ? sticker.position[axis] === 0 : !side || sticker.position[axis] * side >= 2 - width;
      return selected ? index.get(key(rotate(sticker.position, axis, sign), rotate(sticker.normal, axis, sign))) : i;
    });
    let permutation = geometry.map((_, i) => i);
    for (let turns = 1; turns <= 3; turns++) {
      permutation = permutation.map(i => quarter[i]);
      permutations.set(permutationKey({ face, width, turns }), permutation);
    }
  }
}
const inverseMoves = moves => [...moves].reverse().map(move => ({ ...move, turns: 4 - move.turns }));
export const moveText = ({ face, width, turns }) => (width > 1 && /[URFDLB]/.test(face) ? `${width === 2 ? '' : width}${face}w` : face) + (turns === 2 ? '2' : turns === 3 ? "'" : '');

/** Standard outer, wide, slice and rotation notation, groups and commutators. */
export function parseAlg(algorithm = '') {
  if (typeof algorithm !== 'string') throw new TypeError('Algorithm must be text.');
  if (algorithm.length > 200000) throw new Error('Algorithm is too long.');
  const source = algorithm.replace(/[’′`]/g, "'").replace(/²/g, '2');
  let cursor = 0, depth = 0;
  const skip = () => { while (cursor < source.length && /\s/.test(source[cursor])) cursor++; };
  function suffix(moves) {
    skip(); let count = 1;
    if (/\d/.test(source[cursor] || '')) {
      const start = cursor;
      while (/\d/.test(source[cursor] || '')) cursor++;
      count = Number(source.slice(start, cursor));
      if (count < 1 || count > 100) throw new Error('Group repetition must be between 1 and 100.');
    }
    if (moves.length * count > 10000) throw new Error('Algorithm has too many moves.');
    let result = Array.from({ length: count }, () => moves).flat();
    if (source[cursor] === "'") { cursor++; result = inverseMoves(result); }
    return result;
  }
  function sequence(stops = '') {
    if (++depth > 30) throw new Error('Algorithm nesting is too deep.');
    const result = [];
    while (cursor < source.length) {
      skip(); if (cursor >= source.length || stops.includes(source[cursor])) break;
      if (source[cursor] === '(') {
        cursor++; const group = sequence(')');
        if (source[cursor] !== ')') throw new Error('Unclosed algorithm group.');
        cursor++; result.push(...suffix(group));
      } else if (source[cursor] === '[') {
        cursor++; const left = sequence(',:]'), separator = source[cursor++];
        if (separator !== ',' && separator !== ':') throw new Error('Use [A, B] or [A: B].');
        const right = sequence(']');
        if (source[cursor] !== ']') throw new Error('Unclosed commutator.');
        cursor++; result.push(...suffix(separator === ',' ? [...left, ...right, ...inverseMoves(left), ...inverseMoves(right)] : [...left, ...right, ...inverseMoves(left)]));
      } else {
        const token = source.slice(cursor).match(/^([23])?([URFDLBurfdlbMESxyzXYZ])([wW]?)(2'?|'2|')?/);
        if (!token) throw new Error(`Unsupported 3×3 notation at “${source.slice(cursor, cursor + 16)}”.`);
        cursor += token[0].length;
        let face = token[2], width = 1;
        const turns = token[4]?.includes('2') ? 2 : token[4] === "'" ? 3 : 1;
        if (/[xyzXYZ]/.test(face)) {
          if (token[1] || token[3]) throw new Error('Whole-cube rotations cannot have a layer count.');
          face = face.toLowerCase(); width = 3;
        } else if (/[MES]/.test(face)) {
          if (token[1] || token[3]) throw new Error('Slice moves cannot have a layer count.');
          width = 0;
        } else {
          width = token[1] ? Number(token[1]) : token[3] || /[urfdlb]/.test(face) ? 2 : 1;
          if (token[1] && !token[3] && face === face.toUpperCase()) throw new Error('Numbered layers must use wide-turn notation.');
          face = face.toUpperCase();
        }
        result.push({ face, width, turns });
      }
      if (result.length > 10000) throw new Error('Algorithm has too many moves.');
    }
    depth--; return result;
  }
  const moves = sequence(); skip();
  if (cursor !== source.length) throw new Error('Unexpected algorithm delimiter.');
  return moves;
}
export function formatAlg(moves) { return moves.map(moveText).join(' '); }
export function normalizeAlg(algorithm) { return formatAlg(parseAlg(algorithm)); }
export function inverse(algorithm) { return formatAlg(inverseMoves(parseAlg(algorithm))); }
export function simplifyAlg(algorithm) {
  const stack = [];
  for (const move of parseAlg(algorithm)) {
    const previous = stack.at(-1);
    if (previous && previous.face === move.face && previous.width === move.width) {
      previous.turns = (previous.turns + move.turns) % 4;
      if (!previous.turns) stack.pop();
    } else stack.push({ ...move });
  }
  return formatAlg(stack);
}
export const solvedState = () => geometry.map((_, i) => i);
export function checkState(state) {
  if (!Array.isArray(state) || state.length !== 54 || new Set(state).size !== 54 || state.some(value => !Number.isInteger(value) || value < 0 || value >= 54)) throw new Error('Invalid 3×3 sticker state.');
  return state;
}
export function applyAlg(state, algorithm = '') {
  let result = checkState(state).slice();
  for (const move of parseAlg(algorithm)) {
    const permutation = permutations.get(permutationKey(move)), next = Array(54);
    result.forEach((value, i) => { next[permutation[i]] = value; });
    result = next;
  }
  return result;
}
export function facelets(state) {
  checkState(state);
  return Object.fromEntries(FACES.map((face, i) => [face, state.slice(i * 9, i * 9 + 9).map(value => geometry[value].face)]));
}
export const stateKey = state => checkState(state).join(',');
export const CENTRE_INDICES = Object.freeze(FACES.map((_, i) => i * 9 + 4));
const rotationStates = [solvedState()], rotationAlgs = [''], rotationKeys = new Set([CENTRE_INDICES.join(',')]);
for (let i = 0; i < rotationStates.length; i++) for (const move of ['x', 'y', 'z']) {
  const next = applyAlg(rotationStates[i], move), centres = CENTRE_INDICES.map(index => next[index]).join(',');
  if (!rotationKeys.has(centres)) { rotationKeys.add(centres); rotationStates.push(next); rotationAlgs.push([rotationAlgs[i], move].filter(Boolean).join(' ')); }
}
export function referenceRegrip(state) {
  checkState(state);
  const position = rotationStates.findIndex(candidate => CENTRE_INDICES.every(index => candidate[index] === state[index]));
  if (position < 0) throw new Error('The 3×3 centres do not form a valid orientation.');
  return inverse(rotationAlgs[position]);
}
export function canonicalState(state) { return applyAlg(state, referenceRegrip(state)); }
export function isSolved(state) { return canonicalState(state).every((sticker, index) => geometry[sticker].face === geometry[index].face); }
