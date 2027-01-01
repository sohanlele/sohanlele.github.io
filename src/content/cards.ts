import { projects } from './projects'

/** The short name and one-line result shown for each project on the homepage, keyed by slug. */
const short: Record<string, { name: string; result: string }> = {
  'ai-setup': {
    name: 'My AI setup',
    result: 'A harness around Claude and Codex: one shared memory, my rules, and limits on what they do without me.',
  },
  'irix-coach': {
    name: 'IRIX',
    result: 'An iOS app that turns last night’s sleep into three decisions, in under 30 seconds. In TestFlight beta.',
  },
  'robot-sim-test-harness': {
    name: 'Robot arm kinematics',
    result: 'A 7-joint arm tracking a figure-eight on the real robot to about 1 cm.',
  },
  'autonomous-turret': {
    name: 'Projectile-launching vehicle',
    result: 'Drives itself, tracks a target, and aims. I led the mechanical design.',
  },
  prepcaddy: {
    name: 'PrepCaddy',
    result: 'A cutting board with measured containers underneath, prototyped and tested with real users.',
  },
  'mri-headphones': {
    name: 'MRI pneumatic headphones',
    result: 'About 45% better signal-to-noise, with nothing electronic inside the scanner.',
  },
  'apollo-x-etower': {
    name: 'Apollo X eTower',
    result: 'Solar lighting tower. Its cables frayed after about 25 cycles, so I found the cause and fixed it.',
  },
  'autonomous-car': {
    name: 'Autonomous RC car',
    result: 'Fastest GPS race time in the history of the class.',
  },
  irix: {
    name: 'Gym tracking and smart glasses',
    result: 'Prototypes that read the plates on the bar and count reps. They led to the IRIX app.',
  },
  'steerable-needle': {
    name: 'Steerable needle tracking',
    result: 'Found the needle tip in 3D to 2.5 mm, through gel where stereo depth failed.',
  },
  'bci-finger-decoding': {
    name: 'Finger movement decoding',
    result: 'Predicted finger movement from brain recordings, raising correlation from 0.24 to 0.54.',
  },
  'ambient-ai-clinical-documentation': {
    name: 'AI scribe evaluation',
    result: 'Studied a pilot at the Children’s Hospital of Philadelphia and found its top risk: automation bias.',
  },
}

/** In the order of `projects`. */
export const cards = projects.map(({ slug }) => {
  if (!short[slug]) throw new Error(`Add a homepage card for ${slug}`)
  return { slug, ...short[slug] }
})
