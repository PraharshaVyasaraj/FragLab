import React, { useState, useRef, useEffect } from 'react';
import {
  Crosshair,
  Settings,
  RotateCcw,
  ShieldCheck,
  Download,
  ChevronDown,
  Image as ImageIcon,
  FileText,
  Layers,
  Layout as LayoutIcon,
  Play,
  MoreHorizontal,
} from 'lucide-react';
import { ActiveWorkspaceView } from '../types';
import { useFeedback } from './FeedbackProvider';

interface LayoutProps {
  children: React.ReactNode;
  step: 'ingestion' | 'analysis';
  onReset?: () => void;
  search?: React.ReactNode;
  activeView?: ActiveWorkspaceView;
  onNavigate?: (view: ActiveWorkspaceView) => void;
  onOpenSettings?: () => void;
  onLoadDemo?: () => void;
}

const Layout: React.FC<LayoutProps> = ({
  children,
  step,
  onReset,
  search,
  activeView,
  onNavigate,
  onOpenSettings,
  onLoadDemo,
}) => {
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const { showToast } = useFeedback();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(event.target as Node)
      ) {
        setIsMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDownload = async (
    format: 'png' | 'pdf',
    targetId: string,
    filenamePrefix: string,
    scale: number = 1
  ) => {
    const node = document.getElementById(targetId);
    if (!node) {
      showToast('Target layout not found for export.', 'error');
      return;
    }
    try {
      const { toPng } = await import('html-to-image');
      const options = {
        cacheBust: true,
        backgroundColor: '#09090b',
        width: node.scrollWidth,
        height: node.scrollHeight,
        pixelRatio: scale,
      };

      if (format === 'png') {
        const dataUrl = await toPng(node, options);
        const link = document.createElement('a');
        link.download = `${filenamePrefix}${scale > 1 ? '-2x' : ''}-${Date.now()}.png`;
        link.href = dataUrl;
        link.click();
        showToast('Page PNG downloaded.', 'success');
      } else if (format === 'pdf') {
        const dataUrl = await toPng(node, options);
        const { jsPDF } = await import('jspdf');
        const imgProps = new Image();
        imgProps.src = dataUrl;
        await new Promise((resolve) => {
          imgProps.onload = resolve;
        });

        const pdf = new jsPDF({
          orientation: imgProps.width > imgProps.height ? 'landscape' : 'portrait',
          unit: 'px',
          format: [imgProps.width, imgProps.height],
        });
        pdf.addImage(dataUrl, 'PNG', 0, 0, imgProps.width, imgProps.height);
        pdf.save(`${filenamePrefix}-${Date.now()}.pdf`);
        showToast('Page PDF downloaded.', 'success');
      }
    } catch (err) {
      console.error('Failed to download visuals', err);
      showToast('Failed to export page visual.', 'error');
    }
    setIsMoreMenuOpen(false);
  };

  const navItems: Array<{
    label: string;
    view: ActiveWorkspaceView;
    active: boolean;
  }> = [
    {
      label: 'Standings',
      view: { type: 'dashboard' },
      active:
        activeView?.type === 'dashboard' ||
        activeView?.type === 'team' ||
        activeView?.type === 'player',
    },
    {
      label: 'Stats Mode',
      view: { type: 'statistics' },
      active: activeView?.type === 'statistics',
    },
    {
      label: 'Live Lab',
      view: { type: 'live-lab' },
      active: activeView?.type === 'live-lab',
    },
    {
      label: 'Studio',
      view: { type: 'studio' },
      active: activeView?.type === 'studio',
    },
  ];

  return (
    <div
      id="app-visuals-container"
      className="min-h-screen bg-[#09090b] text-zinc-100 font-sans selection:bg-tactical-red selection:text-white flex flex-col"
    >
      <header className="sticky top-0 z-50 backdrop-blur-md bg-[#09090b]/95 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate?.({ type: 'dashboard' })}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group"
          >
            <span className="p-1.5 rounded-sm bg-tactical-red text-white">
              <Crosshair className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              FragLab
            </span>
          </button>

          {/* Zone 2: Navigation & Search */}
          {step === 'analysis' ? (
            <div className="flex-1 flex items-center justify-center gap-6 min-w-0">
              <nav className="hidden md:flex items-center gap-5 shrink-0">
                {navItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onNavigate?.(item.view)}
                    className={`py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                      item.active
                        ? 'text-white border-tactical-red'
                        : 'text-zinc-400 hover:text-white border-transparent'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
              {search && (
                <div className="flex-1 max-w-xs hidden lg:block">{search}</div>
              )}
            </div>
          ) : (
            <div className="flex-1" />
          )}

          {/* Zone 3: Primary Action + Compact Overflow Menu */}
          <div className="flex items-center gap-2 shrink-0">
            {step === 'ingestion' && onLoadDemo && (
              <button
                type="button"
                onClick={onLoadDemo}
                className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-tactical-red hover:bg-red-600 text-white rounded-sm transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Load Demo</span>
              </button>
            )}

            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setIsMoreMenuOpen((prev) => !prev)}
                aria-label="Workspace actions"
                className="flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-sm transition-colors whitespace-nowrap shrink-0"
              >
                <MoreHorizontal className="w-4 h-4" />
                <ChevronDown
                  className={`w-3 h-3 transition-transform ${
                    isMoreMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isMoreMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[#111114] border border-white/15 rounded-sm shadow-xl z-50 overflow-hidden">
                  <div className="px-3 py-2 border-b border-white/10 bg-black/40">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      Page Export
                    </span>
                  </div>

                  <div className="p-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleDownload('png', 'main-content-area', 'fraglab-view', 2)
                      }
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-200 hover:bg-white/10 rounded-sm transition-colors text-left"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-zinc-400" />
                      Download View (PNG)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownload('pdf', 'main-content-area', 'fraglab-view', 2)
                      }
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-zinc-200 hover:bg-white/10 rounded-sm transition-colors text-left"
                    >
                      <FileText className="w-3.5 h-3.5 text-zinc-400" />
                      Download View (PDF)
                    </button>
                  </div>

                  {step === 'analysis' && onReset && (
                    <>
                      <div className="border-t border-white/10" />
                      <div className="p-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsMoreMenuOpen(false);
                            onReset();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 rounded-sm transition-colors text-left"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reset Workspace
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="p-2 hover:bg-white/10 rounded-sm transition-colors text-zinc-400 hover:text-white"
                title="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main
        id="main-content-area"
        className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 w-full relative pb-24 sm:pb-10"
      >
        <div className="relative z-10">{children}</div>
      </main>

      {step === 'analysis' && onNavigate && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[#09090b]/95 backdrop-blur-md border-t border-white/10 z-50 px-4 py-2.5 flex justify-around items-center">
          <button
            type="button"
            onClick={() => onNavigate({ type: 'dashboard' })}
            className={`flex flex-col items-center gap-1 transition-colors ${
              activeView?.type === 'dashboard' ? 'text-white' : 'text-zinc-400'
            }`}
          >
            <LayoutIcon className="w-4 h-4" />
            <span className="text-[10px] font-medium">Standings</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ type: 'statistics' })}
            className={`flex flex-col items-center gap-1 transition-colors ${
              activeView?.type === 'statistics' ? 'text-white' : 'text-zinc-400'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span className="text-[10px] font-medium">Stats</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ type: 'live-lab' })}
            className={`flex flex-col items-center gap-1 transition-colors ${
              activeView?.type === 'live-lab' ? 'text-white' : 'text-zinc-400'
            }`}
          >
            <Crosshair className="w-4 h-4" />
            <span className="text-[10px] font-medium">Live Lab</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ type: 'studio' })}
            className={`flex flex-col items-center gap-1 transition-colors ${
              activeView?.type === 'studio' ? 'text-white' : 'text-zinc-400'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span className="text-[10px] font-medium">Studio</span>
          </button>
        </nav>
      )}

      <footer className="border-t border-white/10 py-5 mt-auto bg-[#09090b]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap justify-between items-center gap-2 text-xs text-zinc-500">
          <span>FragLab</span>
          <span>Browser-local Battle Royale tournament analytics</span>
        </div>
      </footer>
    </div>
  );
};

export default Layout;