type Movement = { name: string; group: string; cue: string };

function group(category: string, moves: Record<string, string>): Movement[] {
  return Object.entries(moves).map(([name, cue]) => ({ name, cue, group: category }));
}

export const movements = [
  ...group('Push', {
    'Bench press': 'Plant both feet and lower the bar under control. Use a spotter or safety arms.',
    'Incline dumbbell press': 'Set a shallow incline and stack your wrists over your elbows.',
    'Overhead press': 'Brace your middle and press vertically while keeping your ribs down.',
    'Push-up':
      'Keep a straight line from shoulders to ankles. Raise your hands on a bench to scale.',
    'Lateral raise': 'Keep a soft bend at the elbow. Raise to shoulder height without swinging.',
    'Chest fly': 'Keep a small elbow bend and bring the handles together in a wide arc.',
    'Triceps pressdown': 'Keep your upper arms still. Straighten your elbows and return slowly.',
    Dip: 'Use stable handles and lower into a comfortable shoulder range.',
  }),
  ...group('Pull', {
    'Dumbbell row': 'Brace with your free hand and draw the weight toward your hip.',
    'Bent-over row': 'Hinge at your hips. Pull the bar toward your lower ribs without rocking.',
    'Seated row': 'Sit tall and bring your elbows toward your back pockets.',
    'Pull-up': 'Pull your elbows toward your ribs. Use assistance for a controlled descent.',
    'Chin-up': 'Face your palms toward you and keep your torso steady.',
    'Lat pulldown': 'Draw the bar toward your upper chest and release slowly.',
    'Biceps curl': 'Keep your elbows close to your sides and avoid swinging.',
    'Face pull': 'Draw the rope toward eye level with your forearms upright.',
  }),
  ...group('Legs', {
    'Air squat': 'Sit down between your hips with heels grounded and knees tracking over toes.',
    'Back squat': 'Set the safety arms, brace, then bend knees and hips together.',
    'Front squat': 'Keep your elbows high and your weight balanced over the middle of each foot.',
    'Goblet squat': 'Hold the weight close to your chest and sit between your heels.',
    Deadlift: 'Keep the bar close, brace and push the floor away.',
    'Romanian deadlift': 'Soften your knees and hinge back until you feel your hamstrings stretch.',
    'Reverse lunge': 'Step back, lower smoothly and push through your front foot.',
    'Bulgarian split squat': 'Support your rear foot on a stable bench and sink straight down.',
    'Leg press': 'Keep your hips on the pad and guide your knees in line with your feet.',
    'Glute bridge': 'Press through your feet to lift your hips. Keep ribs down.',
    'Hip thrust': 'Anchor your upper back to the bench and finish with hips level.',
    'Calf raise': 'Rise onto the balls of your feet, pause and lower with control.',
    'Step-up': 'Plant your whole foot on a stable box and push through that leg.',
    'Leg curl': 'Keep your hips on the pad and draw your heels back smoothly.',
  }),
  ...group('Core', {
    'Dead bug': 'Keep your lower back gently grounded as you extend opposite arm and leg.',
    'Bird dog': 'Extend opposite arm and leg without tipping your hips.',
    'Reverse crunch': 'Curl your pelvis toward your ribs without momentum.',
    'Hanging knee raise': 'From a stable hang, bring your knees up without swinging.',
    'Pallof press': 'Stand sideways to the cable and keep your chest still as you press out.',
    'Mountain climber': 'From a high plank, alternate drawing each knee toward your chest.',
  }),
];

export function findMovements(query: string, category: string) {
  const q = query.toLowerCase().trim();
  return movements.filter(
    (move) =>
      (category === 'All' || move.group === category) && move.name.toLowerCase().includes(q),
  );
}
