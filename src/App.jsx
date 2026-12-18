import { useCallback, useEffect, useState } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { navItems } from './components/navigation';
import { MobileHeader, MobileNav, Sidebar } from './components/Sidebar';
import { isEditableTarget } from './lib/format';
import { useBench } from './state/BenchStore';
import { Focus } from './views/Focus';
import { Scratchpad } from './views/Scratchpad';
import { Settings } from './views/Settings';
import { Snippets } from './views/Snippets';
import { Utilities } from './views/Utilities';

const viewComponents = { scratchpad: Scratchpad, snippets: Snippets, utilities: Utilities, focus: Focus, settings: Settings };

export default function App() {
  const { state, actions } = useBench();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const openPalette = useCallback(() => setPaletteOpen(true), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (paletteOpen || event.metaKey || event.ctrlKey || event.altKey || event.repeat || isEditableTarget(event.target)) return;
      if (event.key.toLowerCase() === 'n') {
        event.preventDefault();
        actions.createNote();
        actions.requestIntent('focus-note');
        return;
      }
      const target = navItems.find((item) => item.shortcut === event.key);
      if (target) {
        event.preventDefault();
        actions.setView(target.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen, actions]);

  const View = viewComponents[state.prefs.view] ?? Scratchpad;

  return (
    <div className="flex h-full overflow-hidden bg-canvas text-fg">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-fg">
        Skip to content
      </a>
      <Sidebar onOpenPalette={openPalette} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileHeader onOpenPalette={openPalette} />
        <main id="main" tabIndex={-1} className="min-h-0 flex-1 overflow-hidden pb-[calc(60px+env(safe-area-inset-bottom))] focus:outline-none md:pb-0">
          <div key={state.prefs.view} className="h-full animate-[viewIn_180ms_ease-out]">
            <View />
          </div>
        </main>
      </div>
      <MobileNav />
      <CommandPalette open={paletteOpen} onClose={closePalette} />
    </div>
  );
}
