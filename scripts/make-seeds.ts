/**
 * Writes the example decks in seed/ (copied into an empty DATA_DIR on first run).
 * Every deck is validated against the real schema, so a typo here fails loudly.
 *
 *   npx tsx scripts/make-seeds.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { Deck, DeckSettings, type Card } from '../shared/schema.js';

const NOW = '2026-12-27T00:00:00.000Z';

function ex(id: string, title: string, duration: number, cues: string[], extra: Partial<Extract<Card, { layout: 'exercise' }>> = {}): Card {
  return { id, layout: 'exercise', title, duration, image: `${id}.svg`, cues, sides: false, reps: '', notes: '', ...extra };
}
function title(id: string, t: string, subtitle: string, duration: number | null): Card {
  return { id, layout: 'title', title: t, subtitle, duration, notes: '' };
}
function txt(id: string, t: string, body: string, notes = ''): Card {
  return { id, layout: 'text', title: t, body, size: 'lg', align: 'start', duration: null, notes };
}

function write(deck: Omit<Deck, 'createdAt' | 'modifiedAt'>): void {
  const full = Deck.parse({ ...deck, createdAt: NOW, modifiedAt: NOW });
  const dir = path.join('seed', full.id);
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'deck.json'), JSON.stringify(full, null, 2) + '\n');
  for (const c of full.cards) {
    const img = 'image' in c ? c.image : null;
    if (img && !fs.existsSync(path.join(dir, 'assets', img))) throw new Error(`${full.id}: missing asset ${img}`);
  }
  console.log(`seed/${full.id}: ${full.cards.length} cards`);
}

// ------------------------------------------------------------------ 7-minute workout
write({
  id: 'seven-minute-workout',
  title: '7-Minute Workout',
  description:
    'The classic high-intensity circuit (Klika & Jordan, ACSM 2013): 12 moves × 30 s with 10 s transitions. Push to about 8/10 effort. The authors suggest 2–3 rounds; set Rounds in the editor.',
  cover: 'jumping-jacks.svg',
  category: 'exercise',
  settings: DeckSettings.parse({
    autoplay: true,
    transition: 'slide',
    rounds: 1,
    restSeconds: 10,
    roundRestSeconds: 60,
    leadInSeconds: 10,
    defaultDuration: 30,
    beeps: true,
    speak: true,
  }),
  cards: [
    ex('jumping-jacks', 'Jumping Jacks', 30, ['Jump feet wide, arms overhead', 'Land softly on the balls of your feet', 'Keep a steady, quick rhythm'], { notes: 'Total body' }),
    ex('wall-sit', 'Wall Sit', 30, ['Back flat against the wall', 'Thighs parallel to the floor', 'Knees over ankles, not past toes'], { notes: 'Lower body' }),
    ex('push-up', 'Push-Up', 30, ['Hands under shoulders', 'Body in one straight line', 'Chest to just above the floor', 'Drop to knees if form breaks']),
    ex('abdominal-crunch', 'Abdominal Crunch', 30, ['Knees bent, feet flat', 'Lift shoulder blades off the floor', "Don't pull on your neck"]),
    ex('step-up', 'Step-Up onto Chair', 30, ['Use a sturdy chair against a wall', 'Drive up through the heel', 'Alternate the leading leg']),
    ex('squat', 'Squat', 30, ['Feet shoulder-width apart', 'Sit back, chest up', 'Thighs to parallel, knees track over toes']),
    ex('triceps-dip', 'Triceps Dip on Chair', 30, ['Hands on the seat edge, fingers forward', 'Bend elbows straight back to ~90°', 'Keep hips close to the chair']),
    ex('plank', 'Plank', 30, ['Elbows under shoulders', 'Squeeze glutes and brace your core', "Don't let the hips sag or pike"]),
    ex('high-knees', 'High Knees / Running in Place', 30, ['Drive knees up to hip height', 'Pump the arms', 'Stay light and fast']),
    ex('lunge', 'Lunge', 30, ['Step forward, drop the back knee', 'Front knee over the ankle', 'Alternate legs']),
    ex('push-up-rotation', 'Push-Up and Rotation', 30, ['One push-up, then rotate to a side plank', 'Reach the top arm to the ceiling', 'Alternate sides each rep']),
    ex('side-plank', 'Side Plank', 30, ['Elbow under shoulder, body straight', 'Lift the hips off the floor', 'Switch sides halfway']),
  ],
});

// ------------------------------------------------------------------ Sciatica
write({
  id: 'sciatica-stretch',
  title: 'Quick Sciatica Stretch',
  description:
    'A gentle ~7-minute routine of common stretches for sciatic and low-back pain: knee-to-chest, piriformis, cat-cow, child’s pose, press-ups, hamstrings and a nerve glide. Mild stretch only, never sharp pain.',
  cover: 'figure-four.svg',
  category: 'exercise',
  settings: DeckSettings.parse({
    autoplay: true,
    transition: 'fade',
    rounds: 1,
    restSeconds: 5,
    switchSeconds: 5,
    leadInSeconds: 5,
    defaultDuration: 30,
    beeps: true,
    speak: true,
  }),
  cards: [
    title(
      'intro',
      'Quick Sciatica Stretch',
      'Move slowly and breathe. A gentle pull is fine; sharp, shooting or spreading pain is not. Stop that stretch if it happens. New numbness, weakness, or bladder/bowel changes mean see a doctor, not stretch.',
      null,
    ),
    ex('knee-to-chest', 'Knee to Chest', 30, ['Lie on your back, knees bent', 'Pull one knee gently toward your chest', 'Keep the low back relaxed on the floor', 'Slow breaths'], { sides: true }),
    ex('figure-four', 'Figure-Four (Piriformis)', 30, ['Cross one ankle over the opposite knee', 'Pull the bottom thigh toward you', 'Feel it deep in the buttock', 'Head and shoulders stay down'], { sides: true }),
    ex('cat-cow', 'Cat–Cow', 45, ['Hands under shoulders, knees under hips', 'Exhale: round your back up', 'Inhale: let the belly drop, look forward', 'Small, slow, pain-free range']),
    ex('childs-pose', "Child's Pose", 45, ['Sit back toward your heels', 'Reach your arms long in front', 'Let your forehead rest down', 'Widen the knees if the hips are tight']),
    ex('prone-press-up', 'Prone Press-Up', 30, ['Lie face down, hands under shoulders', 'Press the chest up, hips stay down', 'Pause, then lower slowly', 'Skip it if leg symptoms spread further down'], { reps: '8–10 slow reps' }),
    ex('hamstring-stretch', 'Hamstring Stretch', 30, ['Heel on a low chair or step, leg straight', 'Hinge forward from the hips, back flat', 'Stop at a gentle pull behind the thigh'], { sides: true }),
    ex('nerve-glide', 'Sciatic Nerve Glide', 30, ['Sit tall at the edge of a chair', 'Straighten the knee, toes up, look up', 'Bend the knee and look down', "Smooth and gentle: a glide, not a stretch"], { sides: true, reps: '10 glides' }),
    title('done', 'All done', 'Walk around for a minute before you sit back down.', null),
  ],
});

// ------------------------------------------------------------------ Toast (teleprompter example)
write({
  id: 'wedding-toast-example',
  title: 'Wedding Toast (example)',
  description: 'A teleprompter-style deck: big text cards you advance yourself. Duplicate it and write your own.',
  cover: null,
  category: 'speech',
  settings: DeckSettings.parse({
    autoplay: false,
    transition: 'slide',
    defaultDuration: null,
    beeps: false,
    speak: false,
    showNotes: true,
  }),
  cards: [
    title('open', 'To Sam & Alex', 'Tap → or press Space to advance', null),
    txt('hello', '', "Good evening, everyone.\n\nFor those who don't know me, I'm Jordan, and I've had the privilege of being Sam's friend for almost twenty years.", 'Pause for the room to settle.'),
    txt('story', '', 'The first time Sam mentioned Alex, we were halfway up a mountain, completely lost, and Sam said — and I quote — "Alex would have brought a map."\n\nThat was the moment I knew.', 'Wait for the laugh.'),
    txt('meaning', '', 'Alex, you bring the map. Sam, you bring the adventure.\n\nTogether you make a pretty great expedition.'),
    txt('raise', '', 'So please, raise your glasses.\n\nTo Sam and Alex — may you always find your way, and each other.', 'Glass up on "raise".'),
    title('cheers', 'Cheers! 🥂', '', null),
  ],
});

// ------------------------------------------------------------------ Procedure (manual stops)
write({
  id: 'jump-start-a-car',
  title: 'Jump-Start a Car',
  description: 'A procedure deck: every card waits for you. Add photos of your own car with image cards in the editor.',
  cover: null,
  category: 'how-to',
  settings: DeckSettings.parse({ autoplay: false, transition: 'none', defaultDuration: null, beeps: false }),
  cards: [
    title('start', 'Jump-Start a Car', 'Both cars off, parking brakes on, keys out.', null),
    txt('red-dead', '1 · Red to dead', 'Clamp RED (+) to the dead battery’s positive terminal.'),
    txt('red-good', '2 · Red to good', 'Clamp the other RED (+) to the good battery’s positive terminal.'),
    txt('black-good', '3 · Black to good', 'Clamp BLACK (−) to the good battery’s negative terminal.'),
    txt('black-ground', '4 · Black to ground', 'Clamp the last BLACK (−) to bare metal on the dead car’s engine block, away from the battery. Not to the dead battery itself.'),
    txt('start-cars', '5 · Start', 'Start the good car, wait 2–3 minutes, then start the dead car.'),
    txt('remove', '6 · Remove in reverse', 'Black from ground → black from good → red from good → red from dead.\n\nDrive at least 20 minutes to recharge.'),
  ],
});

function img(id: string, t: string, image: string, caption: string): Card {
  return { id, layout: 'image', title: t, image, caption, duration: null, notes: '' };
}
function timed(id: string, t: string, body: string, duration: number | null, notes = ''): Card {
  return { ...txt(id, t, body, notes), duration };
}

// ================================================================== EXERCISE

write({
  id: 'box-breathing',
  title: 'Box Breathing',
  description: 'Four counts in, hold, out, hold. Loops until you stop it. Good for winding down or settling nerves before a speech.',
  cover: null,
  category: 'exercise',
  settings: DeckSettings.parse({ autoplay: true, loop: true, transition: 'fade', leadInSeconds: 5, defaultDuration: 4, beeps: false, speak: true }),
  cards: [
    title('in', 'Breathe in', 'through your nose', 4),
    title('hold-1', 'Hold', '', 4),
    title('out', 'Breathe out', 'slowly, through your mouth', 4),
    title('hold-2', 'Hold', '', 4),
  ],
});

write({
  id: 'desk-break-mobility',
  title: 'Desk Break Mobility',
  description: 'Five minutes to undo a long sit: neck, sides, chest, low back, quads and calves. Needs a bit of wall.',
  cover: 'side-reach.svg',
  category: 'exercise',
  settings: DeckSettings.parse({ autoplay: true, transition: 'slide', restSeconds: 5, switchSeconds: 3, leadInSeconds: 5, defaultDuration: 30, beeps: true, speak: true }),
  cards: [
    ex('neck-stretch', 'Neck Side Stretch', 20, ['Tilt your ear toward your shoulder', 'Rest the hand on your head, no pulling', 'Opposite shoulder stays down'], { sides: true }),
    ex('side-reach', 'Overhead Side Reach', 20, ['Arms up, lean to one side', 'Reach long through the fingertips', "Don't twist; stay in one plane"], { sides: true }),
    ex('chest-opener', 'Chest Opener', 30, ['Clasp your hands behind your back', 'Squeeze the shoulder blades together', 'Lift the chest, chin level']),
    ex('back-extension', 'Standing Back Extension', 30, ['Hands on your low back', 'Lean back gently, hips forward', 'Return to tall standing'], { reps: '5 slow reps' }),
    ex('quad-stretch', 'Standing Quad Stretch', 30, ['Hold your ankle behind you', 'Knees together, hips forward', 'Touch a wall or chair for balance'], { sides: true }),
    ex('calf-stretch', 'Calf Stretch at the Wall', 30, ['Hands on the wall, one foot back', 'Back heel down, back leg straight', 'Lean in until you feel the calf'], { sides: true }),
  ],
});

// ================================================================== HOW-TO
// The two generator decks follow doc_library_sync/library/home/survival_homestead/generator.md.
// Update both if the panel or the procedure there changes.

write({
  id: 'switch-to-generator',
  title: 'Switch to the Generator',
  description: 'Grid down → house on the Predator 13000 through the panel interlock. About 10 minutes. Main OFF before generator ON, always.',
  cover: 'panel-gen-on.svg',
  category: 'how-to',
  settings: DeckSettings.parse({ autoplay: false, transition: 'slide', defaultDuration: null, beeps: true, speak: false, showNotes: true }),
  cards: [
    title('start', 'Switch to the Generator', 'Never have the main and the generator breaker ON at once: it back-feeds the grid lines, which can kill a line worker, and wrecks the generator when the grid returns.', null),
    txt('place', '1 · Place it outside', 'At least 20 ft from doors, windows and vents, exhaust pointing away from the house.\n\nNever in the garage or under a covered porch: the exhaust is carbon monoxide.'),
    txt('plug', '2 · Plug it in', 'Cord into the generator’s big 120/240 V 42 A outlet (the straight 4-prong one, far left).\n\nOther end into the Reliance inlet on the house wall: push in, twist to lock.'),
    timed('warm', '3 · Start it and let it warm up', 'Start the generator and let it run before it takes any load.', 90, 'The timer chimes at 0:00; tap next when ready.'),
    img('main-off', '4 · Main breaker OFF', 'panel-main-off.svg', 'Bottom-most breaker → OFF. (It’s normally ON.)'),
    img('shed', '5 · Shed load', 'panel-shed.svg', 'Water heater’s 3 breakers OFF (slots 10+12, 14+16, 18+20), then anything else you don’t want on the generator.'),
    img('gen-on', '6 · Generator breaker ON', 'panel-gen-on.svg', 'Second from the bottom (2 + 4) → ON.'),
    txt('loads', '7 · Loads on one at a time', 'Biggest first, so the generator doesn’t stall.\n\nCheck: lights come on in the rooms you left on, and the generator sounds steady, not bogged down.'),
    txt('while', 'While it runs', '• No well pump: only the ~30 gal left in the pressure tank. Fill containers now.\n• Water heater stays OFF the whole time.\n• Refuel only when it’s off and cool.\n• CO alarm on, on battery.\n• Check the oil every 8 hours of running.'),
  ],
});

write({
  id: 'back-to-grid',
  title: 'Back to the Grid',
  description: 'Power’s back (street and neighbors lit): generator off the panel, main back on, and the water-heater air purge so its elements don’t burn out.',
  cover: 'panel-main-on.svg',
  category: 'how-to',
  settings: DeckSettings.parse({ autoplay: false, transition: 'slide', defaultDuration: null, beeps: true, speak: false, showNotes: true }),
  cards: [
    title('start', 'Back to the Grid', 'Only once the power company’s lights are back: the street, the neighbors.', null),
    txt('loads-off', '1 · Big loads off', 'Turn off the big loads in the house.'),
    img('gen-off', '2 · Generator breaker OFF', 'panel-gen-off.svg', 'Second from the bottom (2 + 4) → OFF.'),
    img('main-on', '3 · Main breaker ON', 'panel-main-on.svg', 'Bottom-most breaker → ON.'),
    txt('breakers', '4 · Breakers back on', 'Turn back on the breakers you switched off, except the water heater’s 3.'),
    timed('purge', '5 · Purge the air', 'The well was off, so there’s air in the pipes. A tankless heater that powers up with air in it can burn out its elements.\n\nOpen every hot tap and run them hard.', 300, 'Leave the taps running into the next step.'),
    img('wh-on', '6 · Water heater ON', 'panel-wh-on.svg', 'With the hot water still running, turn its 3 breakers ON (10+12, 14+16, 18+20).'),
    txt('shutdown', '7 · Put the generator away', 'Stop the generator, let it cool, then unplug the cord from both ends.'),
  ],
});

write({
  id: 'pour-over-coffee',
  title: 'Pour-Over Coffee',
  description: 'A timed 1:16 pour-over: 20 g coffee, 320 g water. Bloom, three pours, drawdown, about 3½ minutes.',
  cover: null,
  category: 'how-to',
  settings: DeckSettings.parse({ autoplay: true, transition: 'fade', defaultDuration: 30, beeps: true, speak: false }),
  cards: [
    title('setup', 'Pour-Over', '20 g coffee, ground medium-fine · 320 g water just off the boil (~95 °C) · press next to start the clock', null),
    txt('rinse', 'Rinse & load', 'Rinse the paper filter with hot water and dump it.\n\nAdd the grounds, shake the bed level, tare the scale.'),
    timed('bloom', 'Bloom', 'Pour 50 g, enough to wet every ground. Give it a gentle swirl.\n\nLet it degas.', 45),
    timed('pour-1', 'First pour → 150 g', 'Slow spirals from the center out. Avoid the filter walls.', 30),
    timed('pour-2', 'Second pour → 250 g', 'Same slow spirals. Keep the water level steady.', 30),
    timed('pour-3', 'Final pour → 320 g', 'Finish the water, then one gentle swirl to flatten the bed.', 30),
    timed('drawdown', 'Drawdown', 'Let it drain. Done around 3:30. Much longer means grind coarser next time; much faster, finer.', 60),
    title('enjoy', 'Enjoy ☕', '', null),
  ],
});

// ================================================================== SPEECH

write({
  id: 'homelab-lightning-talk',
  title: 'My Homelab in 5 Minutes',
  description: 'A lightning talk on timed autoplay: each card gives you ~30 s, so the deck paces you. Notes show your cues.',
  cover: null,
  category: 'speech',
  settings: DeckSettings.parse({ autoplay: true, transition: 'slide', defaultDuration: 30, beeps: false, speak: false, showNotes: true }),
  cards: [
    title('title', 'My Homelab in 5 Minutes', 'One OptiPlex, a stack of containers, zero open ports', 20),
    timed('why', 'Why', 'I wanted my own services at home (docs, media, DNS) without renting them from anyone.', 30, 'Ask: who here pays for 5+ subscriptions?'),
    timed('box', 'The box', 'A Dell OptiPlex 7080 on a gigabit cable to the router.\n\nQuiet, cheap, sips power.', 30, 'Hold up a photo, or just gesture at "a shoebox".'),
    timed('names', 'Names, not IP addresses', 'AdGuard Home answers every *.home name.\n\nlibrary.home, plex.home, kuma.home: all the same machine.', 30),
    timed('door', 'One front door', 'Caddy sits in front and routes each name to the right container.', 30, 'Mention: adding a service = one Caddy line + one DNS name.'),
    timed('away', 'Away from home', 'No ports open to the internet.\n\nTailscale puts my phone on the home network from anywhere.', 30, 'This is the security punchline. Slow down.'),
    timed('runs', 'What runs on it', 'Plex · my notes library · Uptime Kuma watching everything · NocoDB · and the slides you’re looking at.', 30, 'Pause for the meta laugh.'),
    timed('learned', 'What I learned', 'Write it down. Every fix goes into the docs library, so future me never starts from zero.', 30),
    timed('try', 'Try it', 'Any old office PC is a homelab.\n\nStart with one service you’ll actually use.', 30),
    title('thanks', 'Thanks!', 'Questions?', null),
  ],
});

const ignite: [string, string][] = [
  ['Hook', 'Open with a surprising fact, a question, or a tiny story. No “Hi, my name is”.'],
  ['The problem', 'What’s broken, annoying, or unknown? Make the audience feel it.'],
  ['Why you', 'One line on why you, of all people, are telling this.'],
  ['Stakes', 'What happens if nobody fixes this?'],
  ['Turn', 'The moment things changed: the discovery, the attempt, the accident.'],
  ['Point 1', 'Your first big idea, said in one breath.'],
  ['Example', 'A concrete example of point 1. Numbers or a picture beat adjectives.'],
  ['Point 2', 'Second big idea.'],
  ['Example', 'Example of point 2.'],
  ['Point 3', 'Third big idea.'],
  ['Example', 'Example of point 3.'],
  ['Surprise', 'Something that went wrong, or a counterintuitive result.'],
  ['What it means', 'Zoom out: why does this matter beyond you?'],
  ['Objection', 'The obvious “yeah, but…” and your answer.'],
  ['Proof', 'Your best single piece of evidence.'],
  ['Vision', 'What the world looks like if this catches on.'],
  ['Call to action', 'One specific thing the audience can do this week.'],
  ['Callback', 'Return to the hook from slide 1.'],
  ['One line', 'The single sentence you want them to repeat later.'],
  ['Close', 'Thank them. Stop talking. Smile.'],
];
write({
  id: 'ignite-talk-template',
  title: 'Ignite Talk Template',
  description: 'The Ignite format: 20 cards, 15 seconds each, auto-advancing: 5 minutes, no going back. Duplicate it and replace each prompt with your words.',
  cover: null,
  category: 'speech',
  settings: DeckSettings.parse({ autoplay: true, transition: 'slide', defaultDuration: 15, leadInSeconds: 5, beeps: false, speak: false, showNotes: true }),
  cards: ignite.map(([t, body], i) => timed(`s${i + 1}`, `${i + 1} · ${t}`, body, 15)),
});
