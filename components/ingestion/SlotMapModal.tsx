import React from 'react';
import { ClipboardList, X } from 'lucide-react';

interface SlotMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeDay: number;
  activeMatch: number;
  slotListText: string;
  onChangeText: (text: string) => void;
  onSave: () => void;
}

export const SlotMapModal: React.FC<SlotMapModalProps> = ({
  isOpen,
  onClose,
  activeDay,
  activeMatch,
  slotListText,
  onChangeText,
  onSave,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-tactical-black border border-tactical-gray w-full max-w-lg rounded-sm shadow-2xl relative">
        <div className="flex items-center justify-between p-4 border-b border-tactical-gray bg-tactical-dark">
          <h3 className="font-serif text-lg font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <ClipboardList className="w-5 h-5" /> Slot List Mapping
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-tactical-light hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">
          <div className="mb-4 bg-tactical-dark p-3 rounded-sm border border-tactical-gray/50">
            <div className="text-[10px] text-tactical-light font-mono uppercase tracking-widest mb-1">
              Targeting
            </div>
            <div className="text-white font-bold text-lg">
              DAY {activeDay} // MATCH {activeMatch}
            </div>
          </div>
          <p className="text-xs text-tactical-light mb-4 leading-relaxed">
            Paste your slot list below. Format:{' '}
            <strong className="text-white">Slot Number, Team Name, Team Tag</strong>{' '}
            (e.g.,{' '}
            <code className="text-[11px] text-yellow-400 bg-black/40 px-1 py-0.5 rounded font-mono">
              1, Team Soul, SOUL
            </code>
            )
          </p>
          <textarea
            value={slotListText}
            onChange={(e) => onChangeText(e.target.value)}
            className="w-full h-48 bg-black border border-tactical-gray p-3 text-white font-mono text-xs focus:border-tactical-white outline-none rounded-sm resize-none"
            placeholder={'1, Team Soul, SOUL\n2, GodLike, GODL\n3, Global Esports, GE'}
          />
        </div>
        <div className="p-4 border-t border-tactical-gray flex justify-end">
          <button
            type="button"
            onClick={onSave}
            className="px-6 py-2 bg-white text-black font-bold uppercase text-xs tracking-wider rounded-sm hover:bg-zinc-200 transition-colors"
          >
            Save & Map
          </button>
        </div>
      </div>
    </div>
  );
};
