// The exercise library: only facts. The names and tips are in text-en.js and text-ru.js.
// id | main muscles | helping muscles | equipment (one of these is enough) | difficulty 1-3 | type | family | careful with | smallest step kg | extra
// type: weight = kg x reps, reps = only reps, hold = seconds, practice = minutes. extra: side = for each side, prep = warm-up or stretching (it does not count as muscle work)
const TABLE = `
squat|quads,glutes|hamstrings,core|gym|2|weight|squat|knees,lower-back,hips|2.5|
front-squat|quads|glutes,core|gym|3|weight|squat|knees,wrists,hips|2.5|
goblet-squat|quads,glutes|core|dumbbells|1|weight|squat|knees,hips|2|
body-squat|quads,glutes||body|1|reps|squat|knees||
leg-press|quads,glutes|hamstrings|gym|1|weight|squat|knees|5|
leg-extension|quads||gym|1|weight|squat|knees|5|
split-squat|quads,glutes|hamstrings|dumbbells,body|1|weight|lunge|knees|2|side
lunge|quads,glutes|hamstrings|dumbbells,body|2|weight|lunge|knees,ankles|2|side
step-up|quads,glutes|calves|dumbbells,body|1|weight|lunge|knees|2|side
bulgarian-squat|quads,glutes|hamstrings|dumbbells,body|3|weight|lunge|knees,hips,ankles|2|side
rdl|hamstrings,glutes|back|gym,dumbbells|2|weight|hinge|lower-back|2.5|
deadlift|hamstrings,glutes|back,quads|gym|3|weight|hinge|lower-back,hips|2.5|
single-leg-rdl|hamstrings,glutes|core|dumbbells,body|2|weight|hinge|ankles|2|side
band-good-morning|hamstrings,glutes|back|bands|1|reps|hinge|lower-back||
back-extension|hamstrings,glutes|back|gym|1|reps|hinge|lower-back||
hip-thrust|glutes|hamstrings|gym,dumbbells|1|weight|bridge||5|
glute-bridge|glutes|hamstrings|body|1|reps|bridge|||
leg-curl|hamstrings||gym|1|weight|curl-leg||5|
slider-curl|hamstrings|glutes|body|2|reps|curl-leg|||
calf-raise|calves||dumbbells,body|1|weight|calf|ankles|2|
bench-press|chest|triceps,shoulders|gym|2|weight|push|shoulders,elbows|2.5|
db-bench|chest|triceps,shoulders|dumbbells|1|weight|push|shoulders|2|
incline-db-bench|chest,shoulders|triceps|dumbbells|2|weight|push|shoulders|2|
floor-press|chest,triceps|shoulders|dumbbells|1|weight|push||2|
chest-press|chest|triceps,shoulders|gym|1|weight|push|shoulders|5|
cable-fly|chest|shoulders|gym|2|weight|push|shoulders|2.5|
band-press|chest|triceps,shoulders|bands|1|reps|push|||
dip|chest,triceps|shoulders|dips|3|reps|push|shoulders,elbows,wrists||
overhead-press|shoulders|triceps,core|gym|2|weight|press|shoulders,neck,lower-back|2.5|
db-shoulder-press|shoulders|triceps|dumbbells|1|weight|press|shoulders,neck|2|
machine-shoulder-press|shoulders|triceps|gym|1|weight|press|shoulders|5|
band-shoulder-press|shoulders|triceps|bands|1|reps|press|shoulders,neck||
lateral-raise|shoulders||dumbbells|1|weight|raise||1|
triceps-pushdown|triceps||gym|1|weight|triceps|elbows|2.5|
triceps-extension|triceps||dumbbells|1|weight|triceps|elbows,shoulders|2|
lat-pulldown|back|biceps|gym|1|weight|pull|shoulders|5|
band-pulldown|back|biceps|bands|1|reps|pull|||
chin-up|back,biceps|core|bar|3|reps|pull|elbows,shoulders||
seated-row|back|biceps|gym|1|weight|row||5|
db-row|back|biceps|dumbbells|1|weight|row||2|side
barbell-row|back|biceps,hamstrings|gym|2|weight|row|lower-back|2.5|
inverted-row|back|biceps,core|gym,dips|2|reps|row|||
band-row|back|biceps|bands|1|reps|row|||
prone-pull|back|shoulders|body|1|reps|row|neck||
face-pull|shoulders|back|gym,bands|1|weight|rear||2.5|
reverse-fly|shoulders|back|dumbbells|1|weight|rear|lower-back|1|
db-curl|biceps||dumbbells|1|weight|biceps|elbows|1|
band-curl|biceps||bands|1|reps|biceps|elbows||
side-plank|core|shoulders|body|1|hold|core|shoulders||side
hollow-hold|core||body|2|hold|core|neck||
dead-bug|core||body|1|reps|core|||side
bird-dog|core|glutes|body|1|reps|core|wrists||side
hanging-knee-raise|core|back|bar|2|reps|core|shoulders||
pallof-press|core||gym,bands|1|weight|core||2.5|side
dead-hang|back|core|bar|1|hold|path-pull|shoulders||
scapular-pull|back||bar|1|reps|path-pull|shoulders||
band-pull-up|back|biceps|bar|2|reps|path-pull|shoulders,elbows||
negative-pull-up|back|biceps|bar|2|reps|path-pull|shoulders,elbows||
pull-up|back|biceps,core|bar|3|reps|path-pull|shoulders,elbows||
lsit-pull-up|back,core|biceps|bar|3|reps|path-pull|shoulders,elbows||
wall-push-up|chest|triceps,shoulders|body|1|reps|path-push|||
incline-push-up|chest|triceps,shoulders|body|1|reps|path-push|wrists||
knee-push-up|chest|triceps,shoulders|body|1|reps|path-push|wrists||
push-up|chest|triceps,shoulders,core|body|2|reps|path-push|wrists,shoulders||
diamond-push-up|chest,triceps|shoulders,core|body|3|reps|path-push|wrists,elbows,shoulders||
pike-push-up|shoulders|triceps,chest|body|3|reps|path-push|wrists,shoulders,neck||
wrist-prep|core|shoulders|body|1|practice|path-handstand|wrists||
plank|core|shoulders|body|1|practice|path-handstand|wrists||
pike-hold|shoulders|core|body|2|practice|path-handstand|wrists,shoulders||
chest-wall-handstand|shoulders|core|body|2|practice|path-handstand|wrists,shoulders,neck||
toe-pulls|shoulders|core|body|3|practice|path-handstand|wrists,shoulders,neck||
short-handstand|shoulders|core|body|3|practice|path-handstand|wrists,shoulders,neck||
free-handstand|shoulders|core|body|3|practice|path-handstand|wrists,shoulders,neck||
lsit-foot|core|triceps|body|1|hold|path-lsit|wrists||
lsit-one-foot|core|triceps|body|1|hold|path-lsit|wrists||
lsit-tuck|core|triceps|body|2|hold|path-lsit|wrists||
lsit-adv-tuck|core|triceps|body|2|hold|path-lsit|wrists||
lsit-one-leg|core|triceps,quads|body|3|hold|path-lsit|wrists,hips||
lsit-full|core|triceps,quads|body|3|hold|path-lsit|wrists,hips||
wrist-rocks|core||body|1|reps|path-handstand|wrists||prep
shoulder-opener|shoulders|back|body|1|hold|path-handstand|||prep
plank-shrugs|shoulders|core,chest|body|1|reps|path-handstand|wrists||
plank-taps|core|shoulders|body|2|reps|path-handstand|wrists||
box-pike-hold|shoulders|core|body|2|hold|path-handstand|wrists,shoulders||
wall-walk|shoulders|core|body|2|reps|path-handstand|wrists,shoulders,neck||
kick-up|shoulders|core|body|2|reps|path-handstand|wrists,shoulders,neck||
exit-practice|shoulders|core|body|2|reps|path-handstand|wrists,shoulders||side
support-hold|triceps|shoulders,core|dips|1|hold|path-lsit|shoulders||
pike-lifts|core|quads|body|2|reps|path-lsit|hips||
hanging-leg-raise|core|back|bar|3|reps|path-lsit|shoulders||
pike-stretch|hamstrings||body|1|hold|path-lsit|lower-back||prep
hip-flexor-stretch|quads||body|1|hold|path-lsit|knees||side,prep
chin-hold|back|biceps|bar|2|hold|path-pull|shoulders,elbows||
lat-stretch|back||body|1|hold|path-pull|||prep`;

const list = text => (text ? text.split(',') : []);
export const LIBRARY = Object.fromEntries(TABLE.trim().split('\n').map(line => {
  const [id, main, help, eq, level, type, family, care, step, extra] = line.split('|');
  return [id, { id, main: list(main), help: list(help), eq: list(eq), level: Number(level), type, family, care: list(care), step: Number(step) || 1, side: list(extra).includes('side'), prep: list(extra).includes('prep') }];
}));

export const MUSCLES = ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes', 'biceps', 'triceps', 'calves', 'core'];
export const MAJOR = ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes'];
// Which half of the body: legs and upper body are never mixed in a workout for one part
const LOWER = ['quads', 'hamstrings', 'glutes', 'calves'];
export const half = e => (e.main.some(m => LOWER.includes(m)) ? 'lower' : e.main.every(m => m === 'core') ? 'core' : 'upper');
export const EQUIPMENT = ['gym', 'dumbbells', 'bar', 'dips', 'bands', 'body'];
export const AREAS = ['wrists', 'elbows', 'shoulders', 'neck', 'lower-back', 'hips', 'knees', 'ankles'];

// The four calisthenics paths. The order is the way from easy to hard.
export const PATHS = {
  pull: { levels: ['dead-hang', 'scapular-pull', 'band-pull-up', 'negative-pull-up', 'pull-up', 'lsit-pull-up'], helpers: ['lat-pulldown', 'seated-row', 'db-row'] },
  push: { levels: ['wall-push-up', 'incline-push-up', 'knee-push-up', 'push-up', 'diamond-push-up', 'pike-push-up'], helpers: ['db-bench', 'floor-press'] },
  handstand: { levels: ['wrist-prep', 'plank', 'pike-hold', 'chest-wall-handstand', 'toe-pulls', 'short-handstand', 'free-handstand'], helpers: ['pike-push-up', 'hollow-hold'] },
  lsit: { levels: ['lsit-foot', 'lsit-one-foot', 'lsit-tuck', 'lsit-adv-tuck', 'lsit-one-leg', 'lsit-full'], helpers: ['hollow-hold', 'hanging-knee-raise'] },
};

// The levels of the paths. All other exercises can be chosen freely
export const LEVELS = new Set(Object.values(PATHS).flatMap(p => p.levels));

// Small exercises that only help with one skill (wall walk, kick-up...). They are never offered instead of a normal gym exercise
const isDrill = e => e.family.startsWith('path-') && !LEVELS.has(e.id);

// What a person can use with the chosen equipment
export const has = equipment => new Set([...equipment, 'body', ...(equipment.includes('gym') ? EQUIPMENT : [])]);

// who = { equipment, pain, avoid }. Your own exercises have no limits.
export function usable(e, who) {
  return Boolean(e) && !who.avoid?.includes(e.id) && (e.own || e.eq.some(x => has(who.equipment ?? ['gym']).has(x)))
    && !e.care.some(x => who.pain?.includes(x));
}

// Other exercises for the same muscles: the best match is first
export function alternatives(e, who, all = LIBRARY) {
  const points = x => (x.family === e.family ? 4 : 0) + (x.prep && e.prep ? 9 : 0) + e.main.filter(m => x.main.includes(m)).length * 2 + (x.type === e.type ? 1 : 0)
    + (who.love?.includes(x.id) ? 1.5 : 0) - Math.abs(x.level - e.level) * .6 - (x.eq.includes('body') && x.type !== e.type ? .5 : 0);
  return Object.values(all)
    .filter(x => x.id !== e.id && x.type !== 'practice' && (!x.prep || e.prep) && (!isDrill(x) || x.family === e.family) && x.main.some(m => e.main.includes(m)) && usable(x, who))
    .sort((a, b) => points(b) - points(a));
}
