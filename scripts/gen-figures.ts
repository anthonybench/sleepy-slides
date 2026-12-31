/**
 * Generates the stick-figure SVGs used by the example decks in seed/.
 * Each pose is a set of joint coordinates in a 240×180 box (floor at y=160).
 * "near" limbs are drawn solid, "far" limbs faded for depth; an optional ghost
 * pose shows the other end of a movement.
 *
 *   npm run figures
 */
import fs from 'node:fs';
import path from 'node:path';

type P = [number, number];
interface Limb { mid: P; end: P }
interface Pose {
  head: P;
  shoulder: P;
  hip: P;
  /** Bend the spine through this control point (cat/cow). */
  spine?: P;
  armNear: Limb;
  armFar?: Limb;
  legNear: Limb;
  legFar?: Limb;
}
type Prop =
  | 'floor'
  | { wall: number }
  | { chair: { x: number; seat: number; facing: 'left' | 'right' } }
  /** A weight bench: flat seat from x1 to x2 at height y, optionally an inclined back up to `back`. */
  | { bench: { x1: number; x2: number; y: number; back?: P } }
  /** A pull-up bar at height y. */
  | { bar: number };
/** A kettlebell (by the centre of its body; handle drawn above) or a dumbbell (centred on the grip). */
interface Bell { c: P; far?: boolean; db?: boolean }
interface Figure { pose: Pose; ghost?: Pose; props: Prop[]; bells?: Bell[] }

const FIG = '#8f7fe0';
const PROP = '#8a8fa8';

function limb(from: P, l: Limb, opacity = 1): string {
  return `<polyline points="${from.join(',')} ${l.mid.join(',')} ${l.end.join(',')}" opacity="${opacity}"/>`;
}

function drawPose(p: Pose, opacity: number): string {
  const far = 0.5;
  const torso = p.spine
    ? `<path d="M${p.shoulder.join(',')} Q${p.spine.join(',')} ${p.hip.join(',')}" fill="none"/>`
    : `<line x1="${p.shoulder[0]}" y1="${p.shoulder[1]}" x2="${p.hip[0]}" y2="${p.hip[1]}"/>`;
  return `<g opacity="${opacity}" stroke="${FIG}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none">
  ${p.armFar ? limb(p.shoulder, p.armFar, far) : ''}
  ${p.legFar ? limb(p.hip, p.legFar, far) : ''}
  ${torso}
  <line x1="${p.shoulder[0]}" y1="${p.shoulder[1]}" x2="${p.head[0]}" y2="${p.head[1]}" stroke-width="6"/>
  <circle cx="${p.head[0]}" cy="${p.head[1]}" r="11" fill="${FIG}" stroke="none"/>
  ${limb(p.hip, p.legNear)}
  ${limb(p.shoulder, p.armNear)}
</g>`;
}

function drawProp(pr: Prop): string {
  const s = `stroke="${PROP}" stroke-linecap="round" fill="none"`;
  if (pr === 'floor') return `<line x1="12" y1="161" x2="228" y2="161" ${s} stroke-width="3" opacity=".55"/>`;
  if ('wall' in pr) return `<line x1="${pr.wall}" y1="18" x2="${pr.wall}" y2="161" ${s} stroke-width="5"/>`;
  if ('bar' in pr) return `<line x1="70" y1="${pr.bar}" x2="170" y2="${pr.bar}" ${s} stroke-width="5"/>`;
  if ('bench' in pr) {
    const { x1, x2, y, back } = pr.bench;
    return `<g ${s} stroke-width="5">
  <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/>
  <line x1="${x1 + 8}" y1="${y}" x2="${x1 + 8}" y2="161"/>
  <line x1="${x2 - 8}" y1="${y}" x2="${x2 - 8}" y2="161"/>
  ${back ? `<line x1="${x1}" y1="${y}" x2="${back[0]}" y2="${back[1]}"/>` : ''}
</g>`;
  }
  const { x, seat, facing } = pr.chair;
  const w = 50;
  const back = facing === 'right' ? x : x + w;
  return `<g ${s} stroke-width="5">
  <line x1="${x}" y1="${seat}" x2="${x + w}" y2="${seat}"/>
  <line x1="${x + 4}" y1="${seat}" x2="${x + 4}" y2="161"/>
  <line x1="${x + w - 4}" y1="${seat}" x2="${x + w - 4}" y2="161"/>
  <line x1="${back}" y1="${seat}" x2="${back}" y2="${seat - 42}"/>
</g>`;
}

const BELL = '#7a7f99';
function drawBell({ c: [x, y], far, db }: Bell): string {
  if (db)
    return `<g opacity="${far ? 0.5 : 1}" fill="${BELL}">
  <rect x="${x - 11}" y="${y - 1.75}" width="22" height="3.5" rx="1.5"/>
  <rect x="${x - 14}" y="${y - 8}" width="6" height="16" rx="2"/>
  <rect x="${x + 8}" y="${y - 8}" width="6" height="16" rx="2"/>
</g>`;
  return `<g opacity="${far ? 0.5 : 1}">
  <path d="M${x - 6},${y - 5} Q${x - 7},${y - 17} ${x},${y - 17} Q${x + 7},${y - 17} ${x + 6},${y - 5}" fill="none" stroke="${BELL}" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="${x}" cy="${y + 1}" r="9" fill="${BELL}"/>
</g>`;
}

function svg(f: Figure): string {
  const bells = (far: boolean) => (f.bells ?? []).filter((b) => !!b.far === far).map((b) => drawBell(b) + '\n').join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" width="480" height="360">
${f.props.map(drawProp).join('\n')}
${f.ghost ? drawPose(f.ghost, 0.22) : ''}
${bells(true)}${drawPose(f.pose, 1)}
${bells(false)}</svg>
`;
}

const L = (mid: P, end: P): Limb => ({ mid, end });

// ---------------------------------------------------------------- 7-minute workout
const workout: Record<string, Figure> = {
  'jumping-jacks': {
    props: ['floor'],
    pose: {
      head: [120, 34], shoulder: [120, 54], hip: [120, 102],
      armNear: L([98, 38], [86, 16]), armFar: L([142, 38], [154, 16]),
      legNear: L([106, 130], [96, 158]), legFar: L([134, 130], [144, 158]),
    },
    ghost: {
      head: [120, 34], shoulder: [120, 54], hip: [120, 102],
      armNear: L([112, 80], [110, 104]), armFar: L([128, 80], [130, 104]),
      legNear: L([116, 130], [114, 158]), legFar: L([124, 130], [126, 158]),
    },
  },
  'wall-sit': {
    props: ['floor', { wall: 66 }],
    pose: {
      head: [80, 40], shoulder: [78, 60], hip: [80, 110],
      armNear: L([92, 86], [110, 102]),
      legNear: L([120, 110], [120, 158]), legFar: L([118, 112], [116, 158]),
    },
  },
  'push-up': {
    props: ['floor'],
    pose: {
      head: [172, 101], shoulder: [155, 108], hip: [100, 130],
      armNear: L([156, 133], [155, 158]), armFar: L([150, 133], [148, 158]),
      legNear: L([72, 141], [45, 152]),
    },
    ghost: {
      head: [172, 125], shoulder: [155, 132], hip: [100, 142],
      armNear: L([136, 142], [155, 158]),
      legNear: L([72, 148], [45, 154]),
    },
  },
  'abdominal-crunch': {
    props: ['floor'],
    pose: {
      head: [74, 122], shoulder: [90, 134], hip: [130, 150],
      armNear: L([94, 112], [78, 112]),
      legNear: L([156, 114], [182, 154]), legFar: L([152, 116], [176, 154]),
    },
    ghost: {
      head: [58, 148], shoulder: [78, 148], hip: [130, 150],
      armNear: L([72, 130], [60, 140]),
      legNear: L([156, 114], [182, 154]),
    },
  },
  'step-up': {
    props: ['floor', { chair: { x: 142, seat: 118, facing: 'left' } }],
    pose: {
      head: [118, 24], shoulder: [116, 44], hip: [112, 90],
      armNear: L([102, 64], [92, 82]), armFar: L([130, 62], [142, 50]),
      legNear: L([140, 84], [152, 116]), legFar: L([106, 124], [100, 158]),
    },
  },
  squat: {
    props: ['floor'],
    pose: {
      head: [132, 56], shoulder: [124, 74], hip: [104, 118],
      armNear: L([150, 78], [174, 80]), armFar: L([148, 74], [172, 74]),
      legNear: L([146, 122], [126, 158]), legFar: L([142, 124], [120, 158]),
    },
  },
  'triceps-dip': {
    props: ['floor', { chair: { x: 40, seat: 110, facing: 'right' } }],
    pose: {
      head: [98, 64], shoulder: [96, 82], hip: [100, 128],
      armNear: L([74, 94], [88, 110]), armFar: L([72, 90], [84, 110]),
      legNear: L([140, 124], [146, 158]), legFar: L([138, 126], [142, 158]),
    },
  },
  plank: {
    props: ['floor'],
    pose: {
      head: [167, 117], shoulder: [150, 122], hip: [97, 137],
      armNear: L([150, 154], [176, 154]), armFar: L([146, 154], [170, 154]),
      legNear: L([68, 146], [40, 154]),
    },
  },
  'high-knees': {
    props: ['floor'],
    pose: {
      head: [121, 34], shoulder: [118, 54], hip: [115, 100],
      armNear: L([104, 76], [98, 96]), armFar: L([132, 72], [144, 58]),
      legNear: L([144, 96], [142, 128]), legFar: L([112, 130], [110, 158]),
    },
  },
  lunge: {
    props: ['floor'],
    pose: {
      head: [121, 46], shoulder: [120, 66], hip: [118, 112],
      armNear: L([104, 90], [116, 108]),
      legNear: L([160, 122], [166, 158]), legFar: L([90, 148], [60, 156]),
    },
  },
  'push-up-rotation': {
    props: ['floor'],
    pose: {
      head: [166, 86], shoulder: [150, 95], hip: [97, 124],
      armNear: L([150, 65], [150, 36]), armFar: L([150, 126], [150, 158]),
      legNear: L([68, 140], [40, 155]),
    },
  },
  'side-plank': {
    props: ['floor'],
    pose: {
      head: [162, 119], shoulder: [145, 124], hip: [97, 139],
      armNear: L([130, 110], [118, 128]), armFar: L([145, 156], [170, 156]),
      legNear: L([68, 148], [40, 156]),
    },
  },
};

// ---------------------------------------------------------------- sciatica stretches
const sciatica: Record<string, Figure> = {
  'knee-to-chest': {
    props: ['floor'],
    pose: {
      head: [50, 148], shoulder: [68, 149], hip: [120, 150],
      armNear: L([86, 130], [102, 116]),
      legNear: L([100, 116], [126, 128]), legFar: L([156, 152], [192, 154]),
    },
  },
  'figure-four': {
    props: ['floor'],
    pose: {
      head: [50, 148], shoulder: [68, 149], hip: [118, 150],
      armNear: L([96, 136], [128, 128]),
      legNear: L([108, 118], [144, 110]), legFar: L([140, 112], [162, 152]),
    },
  },
  'cat-cow': {
    props: ['floor'],
    pose: {
      head: [166, 120], shoulder: [150, 110], hip: [90, 108], spine: [120, 78],
      armNear: L([150, 134], [150, 158]), armFar: L([146, 134], [146, 158]),
      legNear: L([90, 156], [55, 156]),
    },
    ghost: {
      head: [170, 94], shoulder: [150, 108], hip: [90, 106], spine: [120, 128],
      armNear: L([150, 134], [150, 158]),
      legNear: L([90, 156], [55, 156]),
    },
  },
  'childs-pose': {
    props: ['floor'],
    pose: {
      head: [152, 150], shoulder: [134, 144], hip: [84, 136],
      armNear: L([162, 154], [192, 156]), armFar: L([160, 152], [188, 154]),
      legNear: L([116, 155], [76, 156]),
    },
  },
  'prone-press-up': {
    props: ['floor'],
    pose: {
      head: [154, 104], shoulder: [140, 116], hip: [100, 150],
      armNear: L([142, 138], [150, 156]),
      legNear: L([70, 153], [38, 155]),
    },
    ghost: {
      head: [166, 148], shoulder: [148, 150], hip: [100, 152],
      armNear: L([136, 140], [150, 156]),
      legNear: L([70, 153], [38, 155]),
    },
  },
  'hamstring-stretch': {
    props: ['floor', { chair: { x: 150, seat: 118, facing: 'left' } }],
    pose: {
      head: [140, 46], shoulder: [128, 60], hip: [96, 92],
      armNear: L([136, 82], [142, 100]),
      legNear: L([128, 104], [162, 114]), legFar: L([94, 125], [92, 158]),
    },
  },
  'nerve-glide': {
    props: ['floor', { chair: { x: 56, seat: 112, facing: 'right' } }],
    pose: {
      head: [100, 38], shoulder: [96, 58], hip: [94, 106],
      armNear: L([88, 84], [102, 106]),
      legNear: L([128, 102], [162, 96]), legFar: L([128, 108], [130, 158]),
    },
    ghost: {
      head: [104, 44], shoulder: [96, 58], hip: [94, 106],
      armNear: L([88, 84], [102, 106]),
      legNear: L([128, 108], [126, 158]),
    },
  },
};


// ---------------------------------------------------------------- desk-break mobility
const desk: Record<string, Figure> = {
  'neck-stretch': {
    props: ['floor'],
    pose: {
      head: [107, 38], shoulder: [120, 56], hip: [120, 102],
      armNear: L([98, 42], [102, 28]), armFar: L([130, 80], [132, 104]),
      legNear: L([114, 130], [112, 158]), legFar: L([126, 130], [128, 158]),
    },
  },
  'side-reach': {
    props: ['floor'],
    pose: {
      head: [104, 38], shoulder: [112, 56], hip: [120, 102],
      armNear: L([100, 34], [90, 14]), armFar: L([114, 32], [102, 12]),
      legNear: L([114, 130], [112, 158]), legFar: L([126, 130], [128, 158]),
    },
  },
  'chest-opener': {
    props: ['floor'],
    pose: {
      head: [128, 36], shoulder: [123, 55], hip: [118, 102],
      armNear: L([104, 76], [100, 98]), armFar: L([108, 74], [104, 96]),
      legNear: L([119, 130], [120, 158]), legFar: L([116, 130], [114, 158]),
    },
  },
  'back-extension': {
    props: ['floor'],
    pose: {
      head: [104, 40], shoulder: [112, 57], hip: [122, 102],
      armNear: L([96, 76], [110, 96]),
      legNear: L([124, 130], [124, 158]), legFar: L([121, 130], [118, 158]),
    },
    ghost: {
      head: [122, 34], shoulder: [121, 54], hip: [122, 102],
      armNear: L([108, 76], [118, 96]),
      legNear: L([124, 130], [124, 158]),
    },
  },
  'quad-stretch': {
    props: ['floor'],
    pose: {
      head: [122, 36], shoulder: [120, 54], hip: [120, 102],
      armNear: L([106, 82], [98, 110]), armFar: L([142, 64], [162, 60]),
      legNear: L([120, 134], [96, 112]), legFar: L([121, 130], [122, 158]),
    },
  },
  'calf-stretch': {
    props: ['floor', { wall: 184 }],
    pose: {
      head: [160, 46], shoulder: [150, 62], hip: [118, 102],
      armNear: L([166, 68], [181, 64]), armFar: L([164, 72], [181, 72]),
      legNear: L([150, 128], [158, 158]), legFar: L([98, 130], [78, 158]),
    },
  },
};

// ---------------------------------------------------------------- kettlebells
const STAND = { head: [120, 34] as P, shoulder: [120, 54] as P, hip: [120, 102] as P };
const LEGS = { legNear: L([122, 130], [123, 158]), legFar: L([116, 130], [114, 158]) };
const kettlebell: Record<string, Figure> = {
  'kb-goblet-squat': {
    props: ['floor'],
    pose: {
      head: [132, 56], shoulder: [124, 74], hip: [104, 118],
      armNear: L([140, 98], [143, 82]), armFar: L([137, 96], [140, 82]),
      legNear: L([146, 122], [126, 158]), legFar: L([142, 124], [120, 158]),
    },
    bells: [{ c: [148, 92] }],
  },
  'kb-swing': {
    props: ['floor'],
    pose: {
      head: [118, 34], shoulder: [118, 54], hip: [116, 102],
      armNear: L([140, 58], [162, 62]), armFar: L([138, 60], [160, 64]),
      legNear: L([120, 130], [121, 158]), legFar: L([114, 130], [112, 158]),
    },
    ghost: {
      head: [156, 80], shoulder: [140, 86], hip: [100, 100],
      armNear: L([130, 110], [116, 126]),
      legNear: L([118, 128], [112, 158]),
    },
    bells: [{ c: [166, 76] }],
  },
  'kb-row': {
    props: ['floor'],
    pose: {
      head: [164, 74], shoulder: [148, 82], hip: [100, 98],
      armNear: L([128, 76], [136, 100]), armFar: L([131, 78], [140, 100]),
      legNear: L([114, 128], [108, 158]), legFar: L([110, 128], [102, 158]),
    },
    ghost: {
      head: [164, 74], shoulder: [148, 82], hip: [100, 98],
      armNear: L([148, 106], [148, 128]),
      legNear: L([114, 128], [108, 158]),
    },
    bells: [{ c: [142, 110], far: true }, { c: [138, 110] }],
  },
  'kb-press': {
    props: ['floor'],
    pose: {
      ...STAND,
      armNear: L([134, 36], [132, 16]), armFar: L([131, 36], [129, 16]),
      ...LEGS,
    },
    ghost: { ...STAND, armNear: L([126, 78], [136, 60]), legNear: LEGS.legNear },
    bells: [{ c: [141, 24], far: true }, { c: [144, 24] }],
  },
  'kb-lunge': {
    props: ['floor'],
    pose: {
      head: [121, 46], shoulder: [120, 66], hip: [118, 112],
      armNear: L([122, 88], [124, 106]),
      legNear: L([160, 122], [166, 158]), legFar: L([90, 148], [60, 156]),
    },
    bells: [{ c: [124, 116] }],
  },
  'kb-floor-press': {
    props: ['floor'],
    pose: {
      head: [50, 148], shoulder: [68, 149], hip: [120, 150],
      armNear: L([70, 128], [72, 108]), armFar: L([66, 128], [66, 108]),
      legNear: L([150, 116], [176, 156]), legFar: L([146, 118], [170, 156]),
    },
    ghost: {
      head: [50, 148], shoulder: [68, 149], hip: [120, 150],
      armNear: L([86, 154], [88, 132]),
      legNear: L([150, 116], [176, 156]),
    },
    bells: [{ c: [66, 100], far: true }, { c: [74, 100] }],
  },
  'kb-rdl': {
    props: ['floor'],
    pose: {
      head: [166, 88], shoulder: [150, 94], hip: [102, 96],
      armNear: L([148, 116], [144, 134]), armFar: L([146, 116], [141, 134]),
      legNear: L([108, 126], [106, 158]), legFar: L([104, 126], [100, 158]),
    },
    ghost: { ...STAND, armNear: L([122, 80], [124, 102]), legNear: LEGS.legNear },
    bells: [{ c: [140, 144], far: true }, { c: [145, 144] }],
  },
  'kb-carry': {
    props: ['floor'],
    pose: {
      head: [122, 34], shoulder: [120, 54], hip: [118, 102],
      armNear: L([126, 80], [132, 104]), armFar: L([114, 80], [108, 104]),
      legNear: L([132, 130], [142, 158]), legFar: L([110, 130], [98, 158]),
    },
    bells: [{ c: [107, 114], far: true }, { c: [134, 114] }],
  },
  'kb-halo': {
    props: ['floor'],
    pose: {
      ...STAND,
      armNear: L([144, 46], [138, 30]), armFar: L([140, 48], [134, 30]),
      ...LEGS,
    },
    bells: [{ c: [140, 24] }],
  },
  'kb-curl': {
    props: ['floor'],
    pose: {
      ...STAND,
      armNear: L([122, 82], [142, 70]), armFar: L([119, 82], [138, 70]),
      ...LEGS,
    },
    ghost: { ...STAND, armNear: L([122, 80], [124, 104]), legNear: LEGS.legNear },
    bells: [{ c: [140, 78], far: true }, { c: [145, 78] }],
  },
  'kb-lateral-raise': {
    props: ['floor'],
    pose: {
      ...STAND,
      armNear: L([98, 56], [76, 60]), armFar: L([142, 56], [164, 60]),
      legNear: L([114, 130], [112, 158]), legFar: L([126, 130], [128, 158]),
    },
    ghost: {
      ...STAND,
      armNear: L([112, 80], [110, 104]), armFar: L([128, 80], [130, 104]),
      legNear: L([114, 130], [112, 158]),
    },
    bells: [{ c: [75, 70] }, { c: [165, 70] }],
  },
};

// ---------------------------------------------------------------- gym (dumbbells)
const dumbbell: Record<string, Figure> = {
  'db-bench-press': {
    props: ['floor', { bench: { x1: 40, x2: 140, y: 118 } }],
    pose: {
      head: [50, 104], shoulder: [68, 108], hip: [124, 110],
      armNear: L([70, 87], [70, 66]), armFar: L([66, 87], [66, 66]),
      legNear: L([150, 116], [158, 158]), legFar: L([146, 118], [152, 158]),
    },
    ghost: {
      head: [50, 104], shoulder: [68, 108], hip: [124, 110],
      armNear: L([84, 120], [78, 98]),
      legNear: L([150, 116], [158, 158]),
    },
    bells: [{ c: [66, 64], far: true, db: true }, { c: [70, 64], db: true }],
  },
  'db-incline-press': {
    props: ['floor', { bench: { x1: 90, x2: 140, y: 120, back: [50, 62] } }],
    pose: {
      head: [52, 48], shoulder: [64, 66], hip: [96, 112],
      armNear: L([80, 48], [90, 28]), armFar: L([77, 49], [86, 29]),
      legNear: L([136, 110], [146, 158]), legFar: L([132, 112], [140, 158]),
    },
    ghost: {
      head: [52, 48], shoulder: [64, 66], hip: [96, 112],
      armNear: L([70, 90], [82, 72]),
      legNear: L([136, 110], [146, 158]),
    },
    bells: [{ c: [86, 27], far: true, db: true }, { c: [90, 26], db: true }],
  },
  'db-overhead-press': {
    props: ['floor'],
    pose: { ...STAND, armNear: L([134, 36], [132, 16]), armFar: L([131, 36], [129, 16]), ...LEGS },
    ghost: { ...STAND, armNear: L([126, 78], [136, 60]), legNear: LEGS.legNear },
    bells: [{ c: [129, 14], far: true, db: true }, { c: [132, 14], db: true }],
  },
  'db-squat': {
    props: ['floor'],
    pose: {
      head: [132, 56], shoulder: [124, 74], hip: [104, 118],
      armNear: L([122, 98], [120, 118]), armFar: L([119, 98], [116, 118]),
      legNear: L([146, 122], [126, 158]), legFar: L([142, 124], [120, 158]),
    },
    ghost: { head: [121, 34], shoulder: [120, 54], hip: [118, 102], armNear: L([120, 80], [120, 104]), legNear: L([121, 130], [122, 158]) },
    bells: [{ c: [116, 121], far: true, db: true }, { c: [120, 121], db: true }],
  },
  'pull-up': {
    props: [{ bar: 18 }],
    pose: {
      head: [120, 30], shoulder: [120, 50], hip: [120, 98],
      armNear: L([94, 42], [102, 18]), armFar: L([146, 42], [138, 18]),
      legNear: L([114, 126], [106, 150]), legFar: L([126, 126], [118, 152]),
    },
    ghost: {
      head: [120, 56], shoulder: [120, 76], hip: [120, 124],
      armNear: L([106, 48], [102, 18]), armFar: L([134, 48], [138, 18]),
      legNear: L([116, 150], [110, 172]),
    },
  },
  'db-single-leg-deadlift': {
    props: ['floor'],
    pose: {
      head: [166, 86], shoulder: [150, 92], hip: [110, 98],
      armNear: L([151, 114], [149, 134]),
      legNear: L([114, 128], [114, 158]), legFar: L([80, 96], [50, 94]),
    },
    ghost: { ...STAND, armNear: L([122, 80], [124, 102]), legNear: LEGS.legNear },
    bells: [{ c: [149, 136], db: true }],
  },
  'db-curl': {
    props: ['floor'],
    pose: { ...STAND, armNear: L([122, 82], [142, 70]), armFar: L([119, 82], [138, 70]), ...LEGS },
    ghost: { ...STAND, armNear: L([122, 80], [124, 104]), legNear: LEGS.legNear },
    bells: [{ c: [138, 70], far: true, db: true }, { c: [142, 70], db: true }],
  },
  'db-calf-raise': {
    props: ['floor'],
    pose: {
      head: [120, 26], shoulder: [120, 46], hip: [120, 94],
      armNear: L([122, 72], [123, 96]), armFar: L([118, 72], [117, 96]),
      legNear: L([122, 122], [126, 150]), legFar: L([118, 122], [120, 150]),
    },
    ghost: { ...STAND, armNear: L([122, 80], [123, 104]), legNear: LEGS.legNear },
    bells: [{ c: [117, 98], far: true, db: true }, { c: [123, 98], db: true }],
  },
  'db-fly': {
    props: ['floor', { bench: { x1: 40, x2: 140, y: 118 } }],
    pose: {
      head: [50, 104], shoulder: [68, 108], hip: [124, 110],
      armNear: L([74, 86], [70, 66]),
      legNear: L([150, 116], [158, 158]), legFar: L([146, 118], [152, 158]),
    },
    ghost: {
      head: [50, 104], shoulder: [68, 108], hip: [124, 110],
      armNear: L([88, 104], [106, 112]),
      legNear: L([150, 116], [158, 158]),
    },
    bells: [{ c: [70, 64], db: true }],
  },
  'db-shrug': {
    props: ['floor'],
    pose: {
      head: [120, 30], shoulder: [120, 48], hip: [120, 102],
      armNear: L([104, 72], [96, 96]), armFar: L([136, 72], [144, 96]),
      legNear: L([114, 130], [112, 158]), legFar: L([126, 130], [128, 158]),
    },
    ghost: {
      ...STAND,
      armNear: L([104, 78], [96, 102]), armFar: L([136, 78], [144, 102]),
      legNear: L([114, 130], [112, 158]),
    },
    bells: [{ c: [92, 99], db: true }, { c: [148, 99], db: true }],
  },
  'db-curl-press': {
    props: ['floor'],
    pose: { ...STAND, armNear: L([134, 36], [132, 16]), armFar: L([131, 36], [129, 16]), ...LEGS },
    ghost: { ...STAND, armNear: L([122, 82], [142, 70]), legNear: LEGS.legNear },
    bells: [{ c: [129, 14], far: true, db: true }, { c: [132, 14], db: true }],
  },
};

// ---------------------------------------------------------------- breaker panel diagrams
// Schematic of the house panel (Square D Homeline): branch breakers on top, the water
// heater's three double breakers, then the interlocked generator (2+4) and main breakers.
type Panel = { main: boolean; gen: boolean; wh: boolean; hi: 'main' | 'gen' | 'wh'; say: string };
const ON = '#3f9a55';
const OFF = '#c8455e';
const HI = '#8f7fe0';
function breaker(x: number, y: number, w: number, h: number, on: boolean, label: string): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${on ? ON : OFF}"/>
  <text x="${x + w / 2}" y="${y + h / 2 + 3.5}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${label}</text>`;
}
function panel(p: Panel): string {
  const rows: string[] = [];
  for (let i = 0; i < 6; i++) {
    const y = 18 + i * 12;
    rows.push(`<rect x="62" y="${y}" width="40" height="9" rx="2" fill="${PROP}" opacity=".45"/>`);
    if (i < 2 || i > 4) rows.push(`<rect x="108" y="${y}" width="40" height="9" rx="2" fill="${PROP}" opacity=".45"/>`);
  }
  const wh = [0, 1, 2].map((i) => breaker(108, 42 + i * 12, 40, 9, p.wh, 'WH')).join('\n');
  const box = { main: [62, 138, 86, 20], gen: [62, 112, 86, 20], wh: [104, 38, 48, 38] }[p.hi];
  const [bx, by, bw, bh] = box as [number, number, number, number];
  const cy = by + bh / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" width="480" height="360" font-family="system-ui, sans-serif">
<rect x="52" y="8" width="106" height="160" rx="8" fill="none" stroke="${PROP}" stroke-width="3"/>
${rows.join('\n')}
${wh}
<line x1="58" y1="${104}" x2="152" y2="${104}" stroke="${PROP}" stroke-width="1.5" stroke-dasharray="3 3"/>
${breaker(62, 114, 86, 16, p.gen, `GEN 2+4 · ${p.gen ? "ON" : "OFF"}`)}
${breaker(62, 140, 86, 16, p.main, `MAIN · ${p.main ? 'ON' : 'OFF'}`)}
<rect x="${bx - 3}" y="${by - 3}" width="${bw + 6}" height="${bh + 6}" rx="6" fill="none" stroke="${HI}" stroke-width="4"/>
<line x1="${bx + bw + 4}" y1="${cy}" x2="174" y2="${cy}" stroke="${HI}" stroke-width="4" stroke-linecap="round"/>
<text x="178" y="${cy + 6}" font-size="17" font-weight="800" fill="${HI}">${p.say}</text>
</svg>
`;
}
function writePanels(dir: string, panels: Record<string, Panel>): void {
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, p] of Object.entries(panels)) fs.writeFileSync(path.join(dir, `${name}.svg`), panel(p));
  console.log(`${Object.keys(panels).length} panels → ${dir}`);
}

function writeAll(dir: string, figs: Record<string, Figure>): void {
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, f] of Object.entries(figs)) fs.writeFileSync(path.join(dir, `${name}.svg`), svg(f));
  console.log(`${Object.keys(figs).length} figures → ${dir}`);
}

writeAll('seed/seven-minute-workout/assets', workout);
writeAll('seed/sciatica-stretch/assets', sciatica);
writeAll('seed/desk-break-mobility/assets', desk);
const pick = (names: string[]) => Object.fromEntries(names.map((n) => [n, kettlebell[n]!]));
writeAll('seed/kettlebell-full-body/assets', pick(['kb-goblet-squat', 'kb-swing', 'kb-row', 'kb-press', 'kb-lunge', 'kb-floor-press', 'kb-rdl', 'kb-carry']));
writeAll('seed/kettlebell-arms-shoulders/assets', pick(['kb-halo', 'kb-curl', 'kb-lateral-raise', 'kb-press', 'kb-row']));
const pickDb = (names: string[]) => Object.fromEntries(names.map((n) => [n, dumbbell[n]!]));
writeAll('seed/gym-day-a/assets', pickDb(['db-bench-press', 'db-incline-press', 'db-overhead-press', 'db-squat']));
writeAll('seed/gym-day-b/assets', pickDb(['pull-up', 'db-single-leg-deadlift', 'db-curl']));
writeAll('seed/gym-day-c/assets', pickDb(['db-calf-raise', 'db-fly', 'db-shrug', 'db-curl-press']));
writePanels('seed/switch-to-generator/assets', {
  'panel-main-off': { main: false, gen: false, wh: true, hi: 'main', say: 'OFF' },
  'panel-shed': { main: false, gen: false, wh: false, hi: 'wh', say: 'OFF' },
  'panel-gen-on': { main: false, gen: true, wh: false, hi: 'gen', say: 'ON' },
});
writePanels('seed/back-to-grid/assets', {
  'panel-gen-off': { main: false, gen: false, wh: false, hi: 'gen', say: 'OFF' },
  'panel-main-on': { main: true, gen: false, wh: false, hi: 'main', say: 'ON' },
  'panel-wh-on': { main: true, gen: false, wh: true, hi: 'wh', say: 'ON' },
});
