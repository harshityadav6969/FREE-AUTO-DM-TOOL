// Ready-made workflows a creator can apply to any reel or post in one tap.
import type { MatchMode } from './matcher';

export type WorkflowTemplate = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  description: string;
  match: MatchMode;
  keywords: string[];
  dm: string;
  linkLabel?: string;
  publicReplies: string[];
};

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: 'link-drop',
    name: 'Link drop',
    emoji: '🔗',
    color: '#D62976',
    description: 'Comment a word, get the link in DMs. The classic.',
    match: 'contains',
    keywords: ['LINK'],
    dm: 'Here’s the link you asked for 👇',
    linkLabel: 'Open link',
    publicReplies: ['Sent! Check your DMs 📩', 'Just DMed you 💌', 'Check your inbox 👀'],
  },
  {
    id: 'lead-magnet',
    name: 'Free guide',
    emoji: '🎁',
    color: '#FF3B2F',
    description: 'Give away a guide, checklist or preset pack to grow your list.',
    match: 'contains',
    keywords: ['GUIDE', 'FREE'],
    dm: 'Your free guide is ready! Grab it here 👇',
    linkLabel: 'Get the guide',
    publicReplies: ['Sent you the guide 🎁', 'Check your DMs!'],
  },
  {
    id: 'giveaway',
    name: 'Giveaway entry',
    emoji: '🎉',
    color: '#FEDA75',
    description: 'Every comment counts. DM everyone who enters.',
    match: 'any',
    keywords: [],
    dm: 'You’re in! 🎉 Winners are announced on Friday. Good luck!',
    publicReplies: ['You’re entered 🎉', 'Good luck! 🍀', 'Entry confirmed ✅'],
  },
  {
    id: 'price',
    name: 'Price reply',
    emoji: '💸',
    color: '#4BE3B0',
    description: 'Answer “price?” and “how much” instantly, without the public haggling.',
    match: 'contains',
    keywords: ['price', 'how much', 'cost', 'rate'],
    dm: 'Thanks for asking! Here are the prices and what’s included 👇',
    linkLabel: 'See pricing',
    publicReplies: ['Sent you the details in DM 💌'],
  },
  {
    id: 'course',
    name: 'Course waitlist',
    emoji: '🎓',
    color: '#FF9EC4',
    description: 'Collect intent for your launch and send the waitlist link.',
    match: 'contains',
    keywords: ['COURSE', 'WAITLIST', 'JOIN'],
    dm: 'You’re early 🙌 Join the waitlist and get launch pricing:',
    linkLabel: 'Join waitlist',
    publicReplies: ['DMed you the waitlist link!'],
  },
  {
    id: 'booking',
    name: 'Book a call',
    emoji: '📅',
    color: '#FF8A3D',
    description: 'Turn “interested” comments into booked calls.',
    match: 'contains',
    keywords: ['CALL', 'BOOK', 'interested'],
    dm: 'Let’s talk! Pick a time that works for you:',
    linkLabel: 'Book a call',
    publicReplies: ['Sent you my calendar 📅'],
  },
];

export function templateById(id: string | undefined) {
  return WORKFLOW_TEMPLATES.find((t) => t.id === id);
}
