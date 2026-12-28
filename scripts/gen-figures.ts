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
type Prop = 'floor' | { wall: number } | { chair: { x: number; seat: number; facing: 'left' | 'right' } };
interface Figure { pose: Pose; ghost?: Pose; props: Prop[] }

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

function svg(f: Figure): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" width="480" height="360">
${f.props.map(drawProp).join('\n')}
${f.ghost ? drawPose(f.ghost, 0.22) : ''}
${drawPose(f.pose, 1)}
</svg>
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
