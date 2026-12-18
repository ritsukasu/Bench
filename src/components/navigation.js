import { Braces, NotebookPen, Settings2, Timer, Wrench } from 'lucide-react';

export const navItems = [
  { id: 'scratchpad', label: 'Scratchpad', icon: NotebookPen, shortcut: '1' },
  { id: 'snippets', label: 'Snippets', icon: Braces, shortcut: '2' },
  { id: 'utilities', label: 'Utilities', icon: Wrench, shortcut: '3' },
  { id: 'focus', label: 'Focus', icon: Timer, shortcut: '4' },
  { id: 'settings', label: 'Settings', icon: Settings2, shortcut: '5' },
];
