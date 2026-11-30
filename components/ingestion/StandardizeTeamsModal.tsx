import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Globe,
  Wand2,
  X,
} from 'lucide-react';

interface StandardizeTeamsModalProps {
  isOpen: boolean;
  onClose: () => void;
  scope: 'current' | 'global';
  onScopeChange: (scope: 'current' | 'global') => void;
  targets: [string, number][];
  referenceNames: string[];
  onApply: (nameMap: Record<string, string>) => void;
}

export const StandardizeTeamsModal: React.FC<StandardizeTeamsModalProps> = ({
  isOpen,
  onClose,
  scope,
  onScopeChange,
  targets,
  referenceNames,
  onApply,
}) => {
  const [focusedTarget, setFocusedTarget] = useState<string | null>(null);
  const [mappings, setMappings] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      const initial: Record<string, string> = {};
      targets.forEach(([team]) => {
        initial[team] = team;
      });
      setMappings(initial);
      setFocusedTarget(targets[0]?.[0] || null);
    }
  }, [isOpen, scope, targets]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-tactical-black border border-tactical-gray w-full max-w-4xl rounded-sm shadow-2xl relative max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-tactical-gray bg-tactical-dark">
          <h3 className="font-serif text-lg font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-tactical-red" /> Team Name Standardizer & Reference Registry
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-tactical-light hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-black/50 p-2 flex border-b border-tactical-gray/30">
          <button
            type="button"
            onClick={() => onScopeChange('current')}
            className={`flex-1 py-1.5 text-xs font-bold uppercase rounded-sm transition-all ${
              scope === 'current'
                ? 'bg-tactical-light text-black shadow-sm'
                : 'text-tactical-light hover:text-white'
            }`}
          >
            Current Match
          </button>
          <button
            type="button"
            onClick={() => onScopeChange('global')}
            className={`flex-1 py-1.5 text-xs font-bold uppercase rounded-sm transition-all ${
              scope === 'global'
                ? 'bg-tactical-red text-white shadow-sm'
                : 'text-tactical-light hover:text-white'
            }`}
          >
            <Globe className="w-3 h-3 inline mr-1" />
            Global (All Matches)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 flex-1 min-h-[350px] overflow-hidden">
          <div className="md:col-span-3 border-r border-tactical-gray/40 flex flex-col overflow-y-auto p-4 bg-black/20">
            <div className="text-xs text-tactical-light mb-3 flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 text-tactical-red" />
              <span>
                {scope === 'global'
                  ? 'Correcting team names across ALL matches. Focus an input and click standard names on the right to auto-fill.'
                  : 'Correcting team names in CURRENT match only. Focus an input and click standard names on the right to auto-fill.'}
              </span>
            </div>

            <form
              id="standardize-form"
              onSubmit={(e) => {
                e.preventDefault();
                const map: Record<string, string> = {};
                targets.forEach(([team]) => {
                  const newVal = mappings[team];
                  if (newVal && newVal !== team) {
                    map[team] = newVal;
                  }
                });
                onApply(map);
                onClose();
              }}
            >
              <div className="space-y-2.5">
                {targets.map(([team, count]) => {
                  const isFocused = focusedTarget === team;
                  const mappedValue = mappings[team] ?? team;
                  const isValid = referenceNames.includes(mappedValue);

                  return (
                    <div
                      key={team}
                      onClick={() => setFocusedTarget(team)}
                      className={`flex flex-col gap-2 p-3 rounded-sm border transition-all ${
                        isFocused
                          ? 'bg-tactical-red/5 border-tactical-red/70 shadow-[0_0_8px_rgba(255,51,51,0.08)]'
                          : 'bg-black/40 border-tactical-gray/35 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div
                          className="text-xs font-mono font-bold text-tactical-light truncate flex items-center gap-2"
                          title={team}
                        >
                          <span className="text-white/40">Raw:</span>
                          <span className="text-white font-black">{team}</span>
                          {scope === 'global' && (
                            <span className="text-[9px] bg-white/10 px-1 rounded text-white/50">
                              {count} matches
                            </span>
                          )}
                        </div>
                        {!isValid ? (
                          <span
                            className="text-[9px] font-mono uppercase bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 px-1.5 py-0.5 rounded-sm flex items-center gap-1"
                            title="Not matched to slot list / registered roster"
                          >
                            <AlertCircle className="w-2.5 h-2.5" /> Unregistered Case
                          </span>
                        ) : (
                          <span className="text-[9px] font-mono uppercase bg-green-500/15 border border-green-500/30 text-green-400 px-1.5 py-0.5 rounded-sm flex items-center gap-1">
                            <CheckCircle2 className="w-2.5 h-2.5" /> Validated
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <ArrowRight className="w-3.5 h-3.5 text-tactical-gray" />
                        <input
                          name={team}
                          value={mappedValue}
                          onFocus={() => setFocusedTarget(team)}
                          onChange={(e) => {
                            const val = e.target.value;
                            setMappings((prev) => ({
                              ...prev,
                              [team]: val,
                            }));
                          }}
                          className="flex-1 bg-black border border-tactical-gray p-2 text-white text-sm focus:border-tactical-red outline-none rounded-sm font-mono font-bold"
                          list="team-suggestions"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </form>
          </div>

          <div className="md:col-span-2 bg-[#08080a] flex flex-col overflow-hidden">
            <div className="p-3 border-b border-tactical-gray/30 bg-black/40">
              <h4 className="text-xs font-bold uppercase tracking-widest text-[#00ffcc] flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4 text-tactical-green" /> Reference Registry
              </h4>
              <p className="text-[10px] text-zinc-500 mt-1">
                Match names perfectly with registered rosters:
              </p>
            </div>

            <div className="p-3 overflow-y-auto flex-1 space-y-1.5 custom-scrollbar">
              {referenceNames.length === 0 ? (
                <div className="text-center py-8 text-zinc-600 text-xs font-mono">
                  No registered team names found. Add a slot list first.
                </div>
              ) : (
                referenceNames.map((refName) => {
                  const isUsed = Object.values(mappings).includes(refName);
                  return (
                    <button
                      key={refName}
                      type="button"
                      onClick={() => {
                        if (focusedTarget) {
                          setMappings((prev) => ({
                            ...prev,
                            [focusedTarget]: refName,
                          }));
                        }
                      }}
                      className={`w-full text-left p-2 rounded-sm border text-xs font-mono font-bold flex items-center justify-between transition-all ${
                        isUsed
                          ? 'bg-tactical-green/10 border-tactical-green/40 text-tactical-green'
                          : 'bg-black/40 border-zinc-900 text-zinc-300 hover:bg-white/5 hover:border-zinc-700'
                      }`}
                    >
                      <span className="truncate">{refName}</span>
                      {isUsed ? (
                        <span className="text-[9px] bg-tactical-green/20 border border-tactical-green/40 text-tactical-green px-1.5 py-0.5 rounded-sm flex items-center gap-1 uppercase">
                          <CheckCircle2 className="w-2.5 h-2.5" /> Match
                        </span>
                      ) : (
                        <span className="text-[8px] uppercase tracking-wider text-white/30 px-1 py-0.5 bg-white/5 border border-white/10 rounded-sm">
                          Assign +
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-tactical-gray flex justify-between items-center gap-2 bg-tactical-dark">
          <div className="text-[10px] font-mono text-zinc-500">
            {focusedTarget ? (
              <span>
                Target:{' '}
                <span className="text-[#ff3333] font-bold">{focusedTarget}</span>
              </span>
            ) : (
              <span>Select an input on the left to map name</span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-tactical-light hover:text-white text-xs font-bold uppercase font-sans"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="standardize-form"
              className={`px-6 py-2 font-bold uppercase text-xs tracking-wider rounded-sm transition-colors font-sans ${
                scope === 'global'
                  ? 'bg-tactical-red text-white hover:bg-red-600'
                  : 'bg-tactical-green text-black hover:bg-white'
              }`}
            >
              {scope === 'global' ? 'Apply Globally' : 'Apply Local Fixes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
