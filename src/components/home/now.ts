/**
 * What is on the bench right now. This is the only thing to edit when the work changes:
 * the intro, the board on the wall and the yellow labels all read it.
 * It is public and written by hand. `id` is the object in the room to light up.
 */
export const updated = 'December 2026'

export const now = [
  { id: 'irix-coach', name: 'IRIX', line: 'An app that turns last night’s sleep into a plan for your day', href: '/work/irix-coach' },
  { id: 'ai-setup', name: 'My AI setup', line: 'One memory that Claude and Codex share', href: '/work/ai-setup' },
] as { id: string; name: string; line: string; href?: string }[]
