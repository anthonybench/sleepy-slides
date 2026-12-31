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
function title(id: string, t: string, subtitle: string, duration: number | null, notes = ''): Card {
  return { id, layout: 'title', title: t, subtitle, duration, notes };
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

// ------------------------------------------------------------------ Jump-start (manual procedure)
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

// ------------------------------------------------------------------ Gym days A / B / C
// From the user's gym note: every exercise is 4 sets of 8 reps, dumbbells or kettlebells.
// Each set is its own wait-for-me card; the automatic rest between exercise cards is the
// rest between sets, with the next set previewed.
const GYM = DeckSettings.parse({ autoplay: true, transition: 'slide', restSeconds: 90, leadInSeconds: 0, defaultDuration: null, beeps: true, speak: true, showNotes: true });
function sets(id: string, name: string, weight: string, cues: string[], notes = ''): Card[] {
  return [1, 2, 3, 4].map((n) => ({
    ...ex(`${id}-${n}`, name, 0, cues, { image: `${id}.svg`, reps: `Set ${n} of 4 · 8 reps · ${weight}`, notes }),
    duration: null,
  }));
}

write({
  id: 'gym-day-a',
  title: 'Gym Day A',
  description: 'Flat bench 40 · incline bench 35 · overhead press 15 · squats 20. Four sets of 8, 90 s rest between sets.',
  cover: 'db-bench-press.svg',
  category: 'exercise',
  settings: GYM,
  cards: [
    ...sets('db-bench-press', 'Flat Bench Press', '40 lb', ['Feet flat, shoulder blades pinched into the bench', 'Lower to the sides of your chest', 'Press up and slightly together']),
    ...sets('db-incline-press', 'Incline Bench Press', '35 lb', ['Bench at about 30°', 'Lower to the upper chest, elbows at 45°', 'Press up over the collarbones']),
    ...sets('db-overhead-press', 'Overhead Dumbbell Press', '15 lb', ['Start at shoulder height, palms forward', 'Squeeze glutes and abs; don’t lean back', 'Press straight up, biceps by the ears']),
    ...sets('db-squat', 'Squats', '20 lb', ['Weights at your sides or one held at your chest', 'Sit back and down, chest up', 'Thighs to parallel, knees track over toes']),
  ],
});

write({
  id: 'gym-day-b',
  title: 'Gym Day B',
  description: 'Pull-ups · 1-leg deadlift 30 · curls 15. Four sets of 8, 90 s rest between sets.',
  cover: 'pull-up.svg',
  category: 'exercise',
  settings: GYM,
  cards: [
    ...sets('pull-up', 'Pull-Ups', 'bodyweight', ['Hands just wider than shoulders', 'Pull your chest toward the bar', 'Lower all the way, under control'], 'Can’t get 8? Do what you can, then slow negatives: jump up, lower for 3–5 s.'),
    ...sets('db-single-leg-deadlift', '1-Leg Deadlift', '30 lb', ['Stand on one leg, soft knee', 'Hinge forward, free leg reaches back', 'Hips square to the floor, back flat', 'Alternate legs, or 8 per leg'], 'Touch a wall with the free hand if balance limits you.'),
    ...sets('db-curl', 'Curl', '15 lb', ['Elbows pinned at your sides', 'Curl up, palms up, no swinging', 'Lower slowly, all the way down']),
  ],
});

write({
  id: 'gym-day-c',
  title: 'Gym Day C',
  description: 'Calf raises 15 · flys 10 · shrugs 25 · curl to overhead press 25. Four sets of 8, 90 s rest between sets.',
  cover: 'db-shrug.svg',
  category: 'exercise',
  settings: GYM,
  cards: [
    ...sets('db-calf-raise', 'Calf Raises', '15 lb', ['Weights at your sides', 'Rise as high as you can onto the balls of your feet', 'Pause at the top, lower slowly'], 'Stand on a step edge for a deeper stretch.'),
    ...sets('db-fly', 'Flys', '10 lb', ['Lie on the bench, weights over your chest', 'Slight bend in the elbows, open wide in an arc', 'Stop at a stretch, squeeze back together']),
    ...sets('db-shrug', 'Shrugs', '25 lb', ['Weights at your sides, arms long', 'Lift your shoulders straight up to your ears', 'Pause, then lower slowly; don’t roll them']),
    ...sets('db-curl-press', 'Curl to Overhead Press', '25 lb', ['Curl the weights to your shoulders', 'Rotate palms forward and press overhead', 'Lower to the shoulders, then down to the sides']),
  ],
});

// ------------------------------------------------------------------ Breathing and meditation
// Breathing decks loop on an even beat: the short "Get ready" plays once, then the cycle
// repeats seamlessly (the engine skips the lead-in on each loop and carries timer overshoot).
const BREATH = DeckSettings.parse({ autoplay: true, loop: true, transition: 'fade', leadInSeconds: 3, defaultDuration: 4, beeps: false, speak: true });
const CALM = DeckSettings.parse({ autoplay: true, transition: 'fade', leadInSeconds: 3, defaultDuration: 45, beeps: false, speak: true, showNotes: true });

write({
  id: 'four-seven-eight-breathing',
  title: '4-7-8 Breathing',
  description: 'In for 4, hold for 7, out for 8. The long exhale slows everything down; a few rounds before sleep. Repeats until you stop it.',
  cover: null,
  category: 'exercise',
  settings: BREATH,
  cards: [
    title('in', 'Breathe in', 'quietly, through your nose', 4),
    title('hold', 'Hold', '', 7),
    title('out', 'Breathe out', 'all the way, through your mouth', 8),
  ],
});

write({
  id: 'coherent-breathing',
  title: 'Coherent Breathing',
  description: 'Five seconds in, five out: six slow breaths a minute, no holds. Easy to keep up for 5–10 minutes. Repeats until you stop it.',
  cover: null,
  category: 'exercise',
  settings: BREATH,
  cards: [
    title('in', 'Breathe in', 'slow and smooth, into the belly', 5),
    title('out', 'Breathe out', 'just as slow', 5),
  ],
});

write({
  id: 'physiological-sigh',
  title: 'Physiological Sigh',
  description: 'A double inhale through the nose, then a long, slow exhale. The quickest way to take the edge off; a minute or two is plenty. Repeats until you stop it.',
  cover: null,
  category: 'exercise',
  settings: BREATH,
  cards: [
    title('in', 'Breathe in', 'through your nose', 2),
    title('top-up', 'In again', 'a short sip on top', 1),
    title('out', 'Long breath out', 'slowly, through your mouth, until empty', 6),
  ],
});

write({
  id: 'body-scan',
  title: 'Body Scan',
  description: 'About nine minutes, lying down or sitting. Move your attention slowly from your feet to your head, noticing without changing anything.',
  cover: null,
  category: 'exercise',
  settings: CALM,
  cards: [
    title('settle', 'Settle in', 'Close your eyes. Let the floor or the chair take your weight.', 60, 'If your mind wanders, that’s normal. Just come back to the part of the body you were on.'),
    title('breath', 'Notice your breath', 'Don’t change it. Just feel it come and go.', 60),
    title('feet', 'Feet', 'Toes, soles, heels. Warmth, pressure, tingling, or nothing at all.', 45),
    title('legs', 'Legs', 'Calves, knees, thighs. Let them get heavy.', 45),
    title('hips', 'Hips and lower back', 'Notice where you touch the surface beneath you.', 45),
    title('belly', 'Belly and chest', 'Rising and falling with each breath.', 45),
    title('hands', 'Hands and arms', 'Fingers, palms, wrists, elbows. Let them go loose.', 45),
    title('shoulders', 'Shoulders and neck', 'Let your shoulders drop away from your ears.', 45),
    title('face', 'Face', 'Unclench your jaw. Soften the eyes and forehead.', 45),
    title('whole', 'The whole body', 'Feel it all at once, breathing.', 60),
    title('back', 'Come back', 'Wiggle your fingers and toes. Open your eyes when you’re ready.', 30),
  ],
});

write({
  id: 'grounding-54321',
  title: '5-4-3-2-1 Grounding',
  description: 'A three-minute reset for an anxious or racing mind: name what your senses notice, counting down from five.',
  cover: null,
  category: 'exercise',
  settings: CALM,
  cards: [
    title('pause', 'Pause', 'Feet on the floor. One slow breath.', 15),
    title('see', '5 things you can see', 'Look around. Name them, out loud or in your head.', 40),
    title('feel', '4 things you can feel', 'Your clothes, the chair, the air on your skin.', 35),
    title('hear', '3 things you can hear', 'Near and far.', 30),
    title('smell', '2 things you can smell', 'Or two smells you like.', 25),
    title('taste', '1 thing you can taste', 'Or one thing you’re grateful for.', 20),
    title('breathe', 'One more breath', 'You’re here.', 15),
  ],
});

// ------------------------------------------------------------------ Kettlebells
// Sized for pairs of 5, 10, 15 and 20 lb bells. The weight on each card is a starting point.
const KB = { autoplay: true, transition: 'slide', switchSeconds: 5, leadInSeconds: 10, beeps: true, speak: true } as const;

write({
  id: 'kettlebell-full-body',
  title: 'Kettlebell Full Body',
  description: 'Three rounds of eight moves, 40 s on and 20 s off, about 26 minutes. Squat, hinge, push, pull, lunge and carry with pairs of 10–20 lb bells.',
  cover: 'kb-swing.svg',
  category: 'exercise',
  settings: DeckSettings.parse({ ...KB, rounds: 3, restSeconds: 20, roundRestSeconds: 60, defaultDuration: 40 }),
  cards: [
    ex('kb-goblet-squat', 'Goblet Squat', 40, ['Hold one bell by the horns at your chest', 'Sit down between your heels, chest tall', 'Elbows brush the inside of the knees', 'Drive up through the whole foot'], { reps: 'One 20', notes: 'Too easy by round 3? Pause 2 s at the bottom.' }),
    ex('kb-swing', 'Two-Hand Swing', 40, ['Hike the bell back between your legs', 'Snap the hips forward; the arms just hang on', 'Bell floats to chest height, not higher', 'Back flat; it’s a hinge, not a squat'], { reps: 'One 20', notes: 'Power comes from the hips. If your arms or low back burn, go lighter and reset.' }),
    ex('kb-row', 'Bent-Over Row', 40, ['Hinge forward, back flat, knees soft', 'Pull both bells to your lower ribs', 'Squeeze the shoulder blades, lower slowly'], { reps: 'Pair of 15s' }),
    ex('kb-press', 'Overhead Press', 40, ['Start with the bells racked at your shoulders', 'Squeeze glutes and abs, press straight up', 'Biceps by the ears at the top', 'Lower back to the rack under control'], { reps: 'Pair of 10s', notes: 'Step up to the 15s once 10 clean reps feel easy.' }),
    ex('kb-lunge', 'Reverse Lunge', 30, ['Bells at your sides', 'Step back, lower the back knee toward the floor', 'Front shin stays upright', 'Push through the front heel to stand'], { reps: 'Pair of 10s', sides: true }),
    ex('kb-floor-press', 'Floor Press', 40, ['Lie on your back, knees bent', 'Upper arms on the floor at 45°', 'Press both bells straight up over the chest', 'Lower until the elbows touch down'], { reps: 'Pair of 15s' }),
    ex('kb-rdl', 'Romanian Deadlift', 40, ['Bells in front of your thighs', 'Push the hips back, bells slide down the legs', 'Stop at mid-shin with a flat back', 'Stand tall by squeezing the glutes'], { reps: 'Pair of 20s' }),
    ex('kb-carry', 'Farmer Carry', 40, ['A bell in each hand, arms long', 'Stand tall, shoulders down and back', 'Walk slow, short steps; turn around as needed', 'No room? March in place'], { reps: 'Pair of 20s' }),
  ],
});

write({
  id: 'kettlebell-arms-shoulders',
  title: 'Kettlebell Arms & Shoulders',
  description: 'Three rounds, 30 s on and 15 s off, about 12 minutes. Uses the light bells: halos, curls, raises, presses and rows.',
  cover: 'kb-lateral-raise.svg',
  category: 'exercise',
  settings: DeckSettings.parse({ ...KB, rounds: 3, restSeconds: 15, roundRestSeconds: 45, defaultDuration: 30 }),
  cards: [
    ex('kb-halo', 'Halo', 30, ['Hold one bell upside down by the horns', 'Circle it slowly around your head', 'Ribs down, don’t arch the back', 'Switch direction halfway'], { reps: 'One 10' }),
    ex('kb-curl', 'Biceps Curl', 30, ['Elbows pinned at your sides', 'Curl both bells up, palms facing up', 'Lower slowly, all the way down'], { reps: 'Pair of 10s', notes: 'Pair of 15s if 12 reps feel easy.' }),
    ex('kb-lateral-raise', 'Lateral Raise', 30, ['Bells at your sides, slight bend in the elbows', 'Raise out to shoulder height, no higher', 'Lead with the elbows; lower slowly'], { reps: 'Pair of 5s' }),
    ex('kb-press', 'Overhead Press', 30, ['Start with the bells racked at your shoulders', 'Press straight up, biceps by the ears', 'Lower back to the rack under control'], { reps: 'Pair of 10s' }),
    ex('kb-row', 'Bent-Over Row', 30, ['Hinge forward, back flat, knees soft', 'Pull both bells to your lower ribs', 'Squeeze the shoulder blades, lower slowly'], { reps: 'Pair of 15s' }),
  ],
});

write({
  id: 'box-breathing',
  title: 'Box Breathing',
  description: 'Four counts in, hold, out, hold, repeating on an even beat until you stop it. Good for winding down or settling nerves before a speech.',
  cover: null,
  category: 'exercise',
  settings: BREATH,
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

// ------------------------------------------------------------------ Engine maintenance
// Sources: Harbor Freight manual for item 70476 (Predator 13000 tri-fuel, 458 cc), the Rato
// 740 owner's manual (the BBC62's R740 engine), BigBear's BBC62 manual (oil 1.6 L 10W-30 API SJ;
// its assembly manual's 2.4 L is a known misprint), and Subaru bulletin 02-189-22 (drain plug
// torque and gasket). The Crosstrek's fill is from spec sites, so that deck fills to the dipstick.
const SHOP = DeckSettings.parse({ autoplay: false, transition: 'slide', defaultDuration: null, beeps: true, speak: false, showNotes: true });

write({
  id: 'crosstrek-oil-change',
  title: 'Crosstrek Oil Change',
  description: '2021 Crosstrek Sport (2.5 L): 0W-20 synthetic, new filter and drain-plug gasket. About 45 minutes in the driveway.',
  cover: null,
  category: 'how-to',
  settings: SHOP,
  cards: [
    title('start', 'Crosstrek Oil Change', '2021 Crosstrek Sport · 2.5 L boxer (FB25)', null, 'Subaru’s schedule is 6,000 miles or 6 months; check your Warranty & Maintenance booklet.'),
    txt('parts', 'What you need', '• 5 qt of 0W-20 full synthetic (API SP / ILSAC GF-6)\n• Oil filter: Subaru 15208AA160 (now superseded by 15208AA21A)\n• Drain plug gasket: 803916010 (one-time use)\n• 14 or 17 mm wrench (black original plug is 14 mm, plated replacement 17 mm)\n• Filter wrench, drain pan, funnel, torque wrench, gloves, ramps or jack stands', 'Confirm the filter number against your VIN at the parts counter.'),
    txt('warm', '1 · Warm it up', 'Drive for 5 minutes or idle for a few, so the oil flows. Park on level ground, engine off, parking brake on.', 'Warm, not hot: the oil and exhaust can burn you.'),
    txt('lift', '2 · Get underneath', 'Drive up on ramps or lift on the jack points and set jack stands. Never work under a car held only by a jack.\n\nOpen the access panel in the plastic undercover to reach the drain plug and the filter.'),
    txt('fill-cap', '3 · Open the fill cap', 'Pop the hood and take off the oil fill cap. Lets the oil drain faster, and reminds you the engine is empty.'),
    timed('drain', '4 · Drain the oil', 'Pan under the drain plug. Loosen it, finish by hand pushing inward, then pull it away quickly.\n\nLet it drain until it’s just dripping.', 300, 'Check the old gasket came off with the plug, not stuck to the pan.'),
    txt('plug', '5 · Drain plug back in', 'New gasket 803916010 on the plug. Thread it in by hand, then torque to 30.8 ft-lb (41.7 N·m).', 'Spec from Subaru bulletin 02-189-22. Stripped pans come from overtightening.'),
    txt('filter-off', '6 · Old filter off', 'Move the pan under the filter. Unscrew it with the filter wrench; it will dribble oil. Make sure the old rubber gasket came off with it.'),
    txt('filter-on', '7 · New filter on', 'Wipe the mounting face clean. Smear fresh oil on the new filter’s gasket.\n\nSpin it on by hand until the gasket touches, then ¾ turn more by hand. No tools.'),
    txt('fill', '8 · Fill', 'Close the undercover panel, lower the car to level ground.\n\nPour in 4 quarts, then wait a minute and check the dipstick.', 'Spec sites list about 4.4 qt with the filter for the 2.5 L; the owner’s manual is the final word.'),
    txt('top-up', '9 · Top up to the mark', 'Add a little at a time until the dipstick reads at the upper (F) mark. Don’t overfill. Fill cap back on.'),
    timed('run', '10 · Run and check', 'Start the engine. The oil light should go out within a few seconds.\n\nLet it idle while you look underneath for drips at the plug and filter.', 60),
    txt('final', '11 · Final check', 'Engine off, wait 5 minutes, check the dipstick again and top up if needed.\n\nReset the maintenance reminder if yours shows one. Take the old oil and filter to a recycler.'),
  ],
});

write({
  id: 'chipper-oil-change',
  title: 'BBC62 Chipper: Oil Change',
  description: 'BigBear BBC62 with the Rato R740 V-twin: drain and refill with 1.6 L of 10W-30. First change at 20 hours, then every 6 months or 250 hours.',
  cover: null,
  category: 'how-to',
  settings: SHOP,
  cards: [
    title('start', 'Chipper Oil Change', 'BigBear BBC62 · Rato R740 V-twin', null, 'Interval: first change after 20 hours of break-in, then every 6 months or 250 hours. Check the level before every use.'),
    txt('parts', 'What you need', '• 2 qt of SAE 10W-30, API SJ or newer (capacity is 1.6 L ≈ 1.7 qt)\n• Drain pan, wrench for the drain plug, funnel, rags\n• A new drain plug washer if the old one is crushed', 'The chipper’s assembly manual says 2.4 L. That’s a misprint: the engine holds 1.6 L.'),
    timed('warm', '1 · Warm it up', 'Run the engine for a few minutes with nothing in the hopper. Warm oil drains faster and carries more of the dirt out.', 180),
    txt('safe', '2 · Make it safe', 'Engine off, key out. Wait until the rotor has completely stopped.\n\nDisconnect the battery’s negative cable, and pull both spark plug caps.', 'The rotor coasts for a long time. Never reach toward it until it’s still.'),
    txt('level', '3 · Level and open', 'Make sure the chipper sits level. Wipe around the dipstick, then pull it out.'),
    timed('drain', '4 · Drain', 'Pan under the drain plug at the base of the engine. Remove the plug and its washer and let the oil drain completely.', 300),
    txt('plug', '5 · Plug back in', 'Reinstall the drain plug with its washer and tighten it securely. Wipe up any spill.'),
    txt('fill', '6 · Fill', 'Pour in about 1.4 L (1½ qt) of 10W-30, then check the dipstick.\n\nTo check: wipe it, rest it in the hole without screwing it in, pull it out and read it.'),
    txt('top-up', '7 · Top up', 'Add a little at a time to the upper mark. Stop there: a buyer who filled to 2 L found it over-full.'),
    txt('finish', '8 · Finish', 'Dipstick in and tight. Reconnect the spark plug caps and the battery.\n\nStart it, run a minute, stop, wait, and check the level and the drain plug for leaks.'),
  ],
});

write({
  id: 'chipper-carburetor',
  title: 'BBC62 Chipper: Clean the Carburetor',
  description: 'Stale gas varnishes the carburetor and the engine surges, won’t idle or won’t start. Drain the bowl and clean the main jet and needle valve on the Rato R740.',
  cover: null,
  category: 'how-to',
  settings: SHOP,
  cards: [
    title('start', 'Clean the Carburetor', 'BigBear BBC62 · Rato R740 V-twin', null, 'Symptoms: surging, hunting at full throttle, losing power, or needing choke to run. Work outside, away from flames: gasoline vapor ignites easily.'),
    txt('parts', 'What you need', '• Carburetor cleaner spray and safety glasses\n• Compressed air (a can is fine)\n• Screwdrivers and small sockets, a container for fuel, rags\n• A bowl gasket if the old one is torn\n• Fresh gas with stabilizer for afterwards'),
    txt('safe', '1 · Make it safe', 'Engine off and cold. Key out, rotor stopped.\n\nDisconnect the battery’s negative cable and pull both spark plug caps. Turn the fuel cock OFF.'),
    txt('air', '2 · Air cleaner off', 'Remove the air cleaner cover, the element, and the housing so you can reach the carburetor. Keep dirt out of the open intake.'),
    timed('drain', '3 · Drain the bowl', 'Container under the carburetor. Remove the drain plug at the bottom of the float bowl and let the fuel run out. Look at it: cloudy, dark or smelling like varnish means stale gas.', 120),
    txt('bowl', '4 · Bowl off', 'Remove the float bowl from the bottom of the carburetor. Note how the gasket sits. Expect a little more fuel.'),
    txt('jet', '5 · Clean the main jet', 'Unscrew the main jet. Spray carb cleaner through it, then blow it out with air. Hold it to the light: the hole should be perfectly round and clear.', 'Never push wire or a drill bit through a jet: it enlarges the hole and the engine will run rich.'),
    txt('needle', '6 · Float and needle', 'Check that the float swings freely and the needle valve slides without sticking. Spray and blow out the needle seat and every passage you can see.'),
    txt('clean-bowl', '7 · Clean the bowl', 'Scrub out varnish and sediment from the bowl with carb cleaner and a rag. Blow the drain plug hole clear.'),
    txt('reassemble', '8 · Put it back together', 'Main jet in snug, gasket seated evenly, bowl on, drain plug in. Air cleaner housing, element and cover back on.'),
    txt('leaks', '9 · Fuel on, check for leaks', 'Fill with fresh stabilized gas. Turn the fuel cock ON and watch the bowl for a minute. Any drip: tighten or reseat the gasket.'),
    timed('run', '10 · Start and warm up', 'Reconnect the plug caps and the battery. Start it with choke, ease the choke off, and let it warm up before chipping.', 180, 'Still surging? A full teardown (pilot jet, passages) or a replacement carburetor is next; a dealer can do either.'),
    txt('prevent', 'Next time', 'Use stabilized gas, no more than E10.\n\nBefore storing it for a season: fuel cock OFF, open the bowl drain plug, then fuel cock ON to drain the tank through the carburetor. Plug back in.'),
  ],
});

write({
  id: 'generator-oil-change',
  title: 'Predator 13000: Oil Change',
  description: 'Predator 13000 tri-fuel (458 cc): drain and refill with 1.3 qt of 10W-30. Also part of putting it away for storage.',
  cover: null,
  category: 'how-to',
  settings: SHOP,
  cards: [
    title('start', 'Generator Oil Change', 'Predator 13000 tri-fuel · 458 cc', null, 'Check the oil before every use. The change interval is in the maintenance table on page 28 of the manual.'),
    txt('parts', 'What you need', '• 1.5 qt of SAE 10W-30 (5W-30 when it’s cold out); capacity is 1.3 qt / 1.2 L\n• Drain pan, wrench for the drain plug, funnel, rags'),
    txt('safe', '1 · Make it safe', 'Engine / Battery switch to STOP. Let it cool until it’s warm, not hot.\n\nClose the gasoline fuel valve and pull the spark plug cap.', 'The manual says to wait for the engine to cool: hot oil burns.'),
    txt('access', '2 · Open it up', 'On level ground, open the oil drain door and the access panel. Center the drain pan under the oil drain plug.'),
    timed('drain', '3 · Drain', 'Remove the oil drain plug. Tilt the generator slightly toward the drain so it empties completely.', 300),
    txt('plug', '4 · Plug back in', 'Tilt the generator, reinstall the drain plug, then set it back down level.'),
    txt('fill', '5 · Fill', 'Clean around the oil fill cap / dipstick and unscrew it. Add about 1 qt of 10W-30, then check.', 'Keep it level while filling, or you’ll overfill.'),
    txt('check', '6 · Check the level', 'Insert the dipstick without threading it in, then pull it out. Full is oil right up to the edge of the fill hole. Add a little at a time until it is.'),
    txt('finish', '7 · Finish', 'Thread the cap / dipstick back in. Close the access panel and the oil drain door. Reconnect the spark plug cap.\n\nRecycle the old oil.'),
  ],
});

write({
  id: 'generator-carburetor',
  title: 'Predator 13000: Clean the Carburetor',
  description: 'Surging or won’t start on gasoline? Drain the bowl and clean the main jet, using the same steps as the manual’s altitude-jet swap.',
  cover: null,
  category: 'how-to',
  settings: SHOP,
  cards: [
    title('start', 'Clean the Carburetor', 'Predator 13000 tri-fuel', null, 'If it runs fine on propane but not on gas, the gas side of the carburetor is gummed up. The manual lists a full carburetor cleaning as a qualified-technician job (yearly or 300 hours); this deck covers the bowl and main jet, the usual fix.'),
    txt('parts', 'What you need', '• Carburetor screwdriver (for the main jet)\n• Carb cleaner, compressed air, safety glasses\n• A bowl to catch fuel, rags\n• Spare fuel cup seal and bolt seal: the high-altitude kit includes them'),
    txt('safe', '1 · Make it safe', 'Switch to STOP and let the engine cool. Work outside, no flames, no smoking.\n\nClose the gasoline fuel valve, turn the fuel selector to STORAGE, and pull the spark plug cap.'),
    txt('air', '2 · Move the air cleaner', 'Remove the air cleaner cover, the foam filter and the deflecting plate. Remove the nuts so the air cleaner housing can move aside.'),
    timed('drain', '3 · Drain the bowl', 'Container under the carburetor. Remove the drain bolt at the bottom of the carburetor bowl and let the fuel drain completely. Then put the drain bolt back.', 120),
    txt('solenoid', '4 · Solenoid off', 'Bowl under the fuel cup. Unthread the screws holding the solenoid, then separate the solenoid and its seal from the bolt.', 'Not every unit has a solenoid; skip this if yours doesn’t.'),
    txt('cup', '5 · Fuel cup off', 'Unthread the bolt holding the fuel cup. Remove the bolt, bolt seal, fuel cup and fuel cup seal.'),
    txt('jet', '6 · Main jet out', 'Unscrew the main jet with the carburetor screwdriver.\n\nThe mixing tube is held in by the jet and may fall out. Note which way it faces.'),
    txt('clean', '7 · Clean', 'Spray carb cleaner through the main jet and the mixing tube, then blow them out with air. The jet hole should be round and clear against the light.\n\nScrub varnish out of the fuel cup.', 'Never push wire through the jet.'),
    txt('reassemble', '8 · Reassemble', 'Mixing tube back the same way, then the main jet. Fuel cup seal, fuel cup, bolt seal and bolt: use the new seals if the old ones are damaged.\n\nStart the bolt by finger so it doesn’t cross-thread, then snug it with a wrench.'),
    txt('rest', '9 · Solenoid and air cleaner', 'Solenoid and seal back on with their screws. Air cleaner housing, deflecting plate, foam filter and cover back on; reattach any hoses.'),
    txt('test', '10 · Test', 'Wipe up spills and let the fumes clear before starting. Open the gasoline fuel valve, set the selector to gasoline, check for drips, then start it and let it run.', 'Still rough? The pilot jet and passages need a full cleaning, which the manual leaves to a technician.'),
    txt('prevent', 'Next time', 'Stabilizer in every tank of gas, never more than E10.\n\nBefore storage: fuel valve closed, selector on STORAGE, drain the carburetor bowl. Run it 15–20 minutes every 3 months.\n\nOr run it on propane, which never gums up.'),
  ],
});

// ================================================================== SPEECH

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
