import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  CheckSquare,
  Loader2,
  Merge,
  Redo,
  RefreshCw,
  Save,
  Square,
  Undo,
  Wand2,
} from 'lucide-react';
import { GridField, GridRow } from '../../lib/useTacticalGrid';

interface TacticalGridPanelProps {
  rows: GridRow[];
  showPlayerRank: boolean;
  showAssists: boolean;
  showDamage: boolean;
  showTime: boolean;
  isMobile: boolean;
  readOnly: boolean;
  isProcessing: boolean;
  activeDay: number;
  activeMatch: number;
  selectedIndices: Set<number>;
  canUndo: boolean;
  canRedo: boolean;
  bulkField: GridField;
  bulkValue: string;
  onBulkFieldChange: (field: GridField) => void;
  onBulkValueChange: (val: string) => void;
  onApplyBulk: () => void;
  onToggleSelection: (idx: number) => void;
  onToggleAll: (count: number) => void;
  onGridChange: (idx: number, field: GridField, value: string) => void;
  onGridPaste: (
    e: React.ClipboardEvent,
    idx: number,
    field: GridField
  ) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenSlotMap: () => void;
  onOpenStandardize: () => void;
  onSyncTeams: () => void;
  onMergeDuplicates: () => void;
  onCloneRoster: () => void;
  onClearGrid: () => void;
  onAppendRows: () => void;
  onSaveMatch: () => void;
}

const ROW_HEIGHT = 38;

export const TacticalGridPanel: React.FC<TacticalGridPanelProps> = ({
  rows,
  showPlayerRank,
  showAssists,
  showDamage,
  showTime,
  isMobile,
  readOnly,
  isProcessing,
  activeDay,
  activeMatch,
  selectedIndices,
  canUndo,
  canRedo,
  bulkField,
  bulkValue,
  onBulkFieldChange,
  onBulkValueChange,
  onApplyBulk,
  onToggleSelection,
  onToggleAll,
  onGridChange,
  onGridPaste,
  onUndo,
  onRedo,
  onOpenSlotMap,
  onOpenStandardize,
  onSyncTeams,
  onMergeDuplicates,
  onCloneRoster,
  onClearGrid,
  onAppendRows,
  onSaveMatch,
}) => {
  const [scrollTop, setScrollTop] = useState(0);
  const gridScrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setScrollTop(0);
    if (gridScrollContainerRef.current) {
      gridScrollContainerRef.current.scrollTop = 0;
    }
  }, [activeDay, activeMatch]);

  const colSpanCount = useMemo(() => {
    return (
      7 +
      (showPlayerRank ? 1 : 0) +
      (showAssists ? 1 : 0) +
      (showDamage ? 1 : 0) +
      (showTime ? 1 : 0)
    );
  }, [showPlayerRank, showAssists, showDamage, showTime]);

  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - 10);
  const endIndex = Math.min(
    rows.length,
    Math.ceil((scrollTop + 610) / ROW_HEIGHT) + 10
  );
  const paddingTop = startIndex * ROW_HEIGHT;
  const paddingBottom = (rows.length - endIndex) * ROW_HEIGHT;

  return (
    <div className="flex flex-col gap-4 h-full animate-in fade-in">
      <div className="flex flex-wrap justify-between items-center bg-black/30 p-3 rounded-sm border border-tactical-gray/50 gap-2">
        <div className="flex items-center gap-2">
          <div className="text-xs font-mono text-tactical-light flex items-center gap-2">
            <span className="text-white font-bold">STAGING AREA</span>
          </div>
          <div className="w-px h-4 bg-tactical-gray/50 mx-1" />
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="p-1.5 text-tactical-light hover:text-white disabled:opacity-30 rounded-sm hover:bg-white/5"
            title="Undo"
          >
            <Undo className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="p-1.5 text-tactical-light hover:text-white disabled:opacity-30 rounded-sm hover:bg-white/5"
            title="Redo"
          >
            <Redo className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenSlotMap}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase bg-tactical-gray text-white rounded-sm hover:bg-white/20"
          >
            Slot Map
          </button>
          <div className="w-px h-4 bg-tactical-gray/50 mx-1" />
          <button
            type="button"
            onClick={onOpenStandardize}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase text-blue-400 border border-blue-400/30 rounded-sm hover:bg-blue-400/10"
            title="Rename teams in bulk"
          >
            <Wand2 className="w-3 h-3" /> Standardize
          </button>
          <button
            type="button"
            onClick={onSyncTeams}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase text-green-400 border border-green-400/30 rounded-sm hover:bg-green-400/10"
            title="Sync Team Names by Rank"
          >
            <RefreshCw className="w-3 h-3" /> Sync Teams
          </button>
          <button
            type="button"
            onClick={onMergeDuplicates}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase text-purple-400 border border-purple-400/30 rounded-sm hover:bg-purple-400/10"
            title="Merge rows with same Name+Team"
          >
            <Merge className="w-3 h-3" /> Merge Dups
          </button>
          <div className="w-px h-4 bg-tactical-gray/50 mx-1" />
          <button
            type="button"
            onClick={onCloneRoster}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase text-tactical-light border border-tactical-gray rounded-sm hover:text-white"
          >
            Clone D1
          </button>
          <button
            type="button"
            onClick={onClearGrid}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase text-tactical-red border border-tactical-red/30 rounded-sm hover:bg-tactical-red/10"
          >
            Clear
          </button>
        </div>
      </div>

      {selectedIndices.size > 0 && !readOnly && (
        <div className="bg-tactical-dark border border-tactical-gray p-2 rounded-sm flex items-center gap-4 animate-in slide-in-from-top-2">
          <div className="text-[10px] font-bold uppercase text-tactical-light px-2">
            {selectedIndices.size} Selected
          </div>
          <div className="w-px h-4 bg-tactical-gray" />
          <div className="flex items-center gap-2 flex-1">
            <Calculator className="w-3.5 h-3.5 text-yellow-500" />
            <select
              value={bulkField}
              onChange={(e) => onBulkFieldChange(e.target.value as GridField)}
              className="bg-black border border-tactical-gray text-xs text-white p-1.5 rounded-sm outline-none focus:border-yellow-500"
            >
              <option value="kills">Kills</option>
              {showDamage && <option value="damage">Damage</option>}
              {showAssists && <option value="assists">Assists</option>}
              {showTime && <option value="time">Time</option>}
              <option value="adjustment">Adjust</option>
              <option value="rank">Team Rank</option>
              {showPlayerRank && <option value="playerRank">Player Rank</option>}
            </select>
            <input
              value={bulkValue}
              onChange={(e) => onBulkValueChange(e.target.value)}
              placeholder="+10 or 5 or *1.2"
              className="bg-black border border-tactical-gray text-xs text-white p-1.5 rounded-sm outline-none focus:border-yellow-500 w-32"
            />
            <button
              type="button"
              onClick={onApplyBulk}
              className="px-3 py-1.5 bg-yellow-500/10 border border-yellow-500 text-yellow-500 text-[10px] font-bold uppercase rounded-sm hover:bg-yellow-500 hover:text-black transition-colors"
            >
              Apply Bulk
            </button>
          </div>
        </div>
      )}

      {isMobile ? (
        <div className="border border-tactical-gray rounded-sm bg-black/60 p-2 max-h-[600px] overflow-y-auto space-y-3">
          <div className="flex justify-between items-center px-1 py-1.5 border-b border-tactical-gray/30 mb-2">
            <span className="text-[10px] font-mono text-tactical-light uppercase">
              Staging Area ({rows.length} Rows)
            </span>
            <button
              type="button"
              onClick={() => onToggleAll(rows.length)}
              className="cursor-pointer flex items-center gap-1.5 text-[10px] font-bold text-white font-mono bg-tactical-gray/30 px-2 py-1 rounded-sm border border-tactical-gray/40"
            >
              {selectedIndices.size === rows.length && rows.length > 0 ? (
                <>
                  <CheckSquare className="w-3.5 h-3.5 text-tactical-green" />{' '}
                  Unselect All
                </>
              ) : (
                <>
                  <Square className="w-3.5 h-3.5 text-tactical-gray" /> Select All
                </>
              )}
            </button>
          </div>

          {rows.map((row, idx) => (
            <div
              key={row.rowId || `row-${idx}`}
              className={`p-3 bg-black border rounded-sm transition-all relative ${
                selectedIndices.has(idx)
                  ? 'bg-white/5 border-tactical-green/40'
                  : 'border-tactical-gray/25 hover:border-tactical-gray/55'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => onToggleSelection(idx)}
                  className="cursor-pointer py-1 pr-1"
                >
                  {selectedIndices.has(idx) ? (
                    <CheckSquare className="w-4 h-4 text-tactical-green" />
                  ) : (
                    <Square className="w-4 h-4 text-tactical-gray" />
                  )}
                </button>
                <span className="text-tactical-gray text-xs font-mono shrink-0">
                  #{idx + 1}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className="text-[10px] text-tactical-light font-mono"
                    title="Team Position/Rank"
                  >
                    T.Pos:
                  </span>
                  <input
                    value={row.rank}
                    onChange={(e) => onGridChange(idx, 'rank', e.target.value)}
                    onPaste={(e) => onGridPaste(e, idx, 'rank')}
                    className="w-10 bg-black/60 border border-tactical-gray/50 p-1 text-center text-white text-xs rounded-sm focus:border-tactical-red outline-none font-bold"
                    placeholder="-"
                  />
                </div>

                <div className="flex-1 min-w-[100px]">
                  <input
                    value={row.team}
                    onChange={(e) => onGridChange(idx, 'team', e.target.value)}
                    onPaste={(e) => onGridPaste(e, idx, 'team')}
                    list="team-suggestions"
                    className="w-full bg-black/60 border border-tactical-gray/50 p-1 px-2 text-white font-bold text-xs rounded-sm focus:border-tactical-red outline-none"
                    placeholder="Team"
                  />
                </div>
              </div>

              <div className="flex gap-2 mb-3">
                {showPlayerRank && (
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className="text-[10px] text-tactical-green font-mono"
                      title="Player Position/Rank"
                    >
                      P.Pos:
                    </span>
                    <input
                      value={row.playerRank}
                      onChange={(e) =>
                        onGridChange(idx, 'playerRank', e.target.value)
                      }
                      onPaste={(e) => onGridPaste(e, idx, 'playerRank')}
                      className="w-10 bg-black/60 border border-tactical-gray/50 p-1 text-center text-tactical-green text-xs rounded-sm focus:border-tactical-red outline-none font-bold"
                      placeholder="#"
                    />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    value={row.player}
                    onChange={(e) =>
                      onGridChange(idx, 'player', e.target.value)
                    }
                    onPaste={(e) => onGridPaste(e, idx, 'player')}
                    list="player-suggestions"
                    className="w-full bg-black/60 border border-tactical-gray/50 p-1 px-2 text-white text-xs rounded-sm focus:border-tactical-red outline-none"
                    placeholder="Player Name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-2 border-t border-tactical-gray/10">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] text-tactical-light font-mono uppercase tracking-wider">
                    Kills
                  </span>
                  <input
                    value={row.kills}
                    onChange={(e) =>
                      onGridChange(idx, 'kills', e.target.value)
                    }
                    onPaste={(e) => onGridPaste(e, idx, 'kills')}
                    className="w-full bg-black/60 border border-tactical-gray/40 p-1 text-center text-white text-xs rounded-sm focus:border-tactical-red outline-none font-mono"
                    placeholder="0"
                  />
                </div>
                {showAssists && (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[9px] text-tactical-light font-mono uppercase tracking-wider">
                      Ast
                    </span>
                    <input
                      value={row.assists}
                      onChange={(e) =>
                        onGridChange(idx, 'assists', e.target.value)
                      }
                      onPaste={(e) => onGridPaste(e, idx, 'assists')}
                      className="w-full bg-black/60 border border-tactical-gray/40 p-1 text-center text-white text-xs rounded-sm focus:border-tactical-red outline-none font-mono"
                      placeholder="0"
                    />
                  </div>
                )}
                {showDamage && (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[9px] text-tactical-light font-mono uppercase tracking-wider">
                      Dmg
                    </span>
                    <input
                      value={row.damage}
                      onChange={(e) =>
                        onGridChange(idx, 'damage', e.target.value)
                      }
                      onPaste={(e) => onGridPaste(e, idx, 'damage')}
                      className="w-full bg-black/60 border border-tactical-gray/40 p-1 text-center text-white text-xs rounded-sm focus:border-tactical-red outline-none font-mono"
                      placeholder="0"
                    />
                  </div>
                )}
                {showTime && (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[9px] text-tactical-light font-mono uppercase tracking-wider">
                      Time
                    </span>
                    <input
                      value={row.time}
                      onChange={(e) =>
                        onGridChange(idx, 'time', e.target.value)
                      }
                      onPaste={(e) => onGridPaste(e, idx, 'time')}
                      className="w-full bg-black/60 border border-tactical-gray/40 p-1 text-center text-white text-xs rounded-sm focus:border-tactical-red outline-none font-mono"
                      placeholder="00:00"
                    />
                  </div>
                )}
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] text-yellow-500 font-mono uppercase tracking-wider font-bold">
                    Adj.
                  </span>
                  <input
                    value={row.adjustment}
                    onChange={(e) =>
                      onGridChange(idx, 'adjustment', e.target.value)
                    }
                    onPaste={(e) => onGridPaste(e, idx, 'adjustment')}
                    className="w-full bg-black/60 border border-tactical-gray/40 p-1 text-center text-yellow-500 font-bold text-xs rounded-sm focus:border-yellow-500 outline-none font-mono"
                    placeholder="+/-"
                  />
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={onAppendRows}
            className="w-full py-3 bg-tactical-dark text-tactical-light text-xs font-bold uppercase tracking-widest hover:bg-white/5 border border-dashed border-tactical-gray/30 rounded-sm mt-2 flex items-center justify-center gap-2"
          >
            + Add More Rows
          </button>
        </div>
      ) : (
        <div
          ref={gridScrollContainerRef}
          onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          className="overflow-x-auto border border-tactical-gray rounded-sm bg-black max-h-[600px] overflow-y-auto tactical-panel"
        >
          <table className="w-full text-left text-xs font-mono border-collapse relative">
            <thead className="sticky top-0 z-10">
              <tr className="bg-tactical-dark text-tactical-light border-b border-tactical-gray">
                <th className="p-2 border-r border-tactical-gray/30 w-8 text-center bg-tactical-dark z-20 sticky left-0">
                  <button
                    type="button"
                    onClick={() => onToggleAll(rows.length)}
                    className="cursor-pointer flex justify-center w-full"
                  >
                    {selectedIndices.size === rows.length && rows.length > 0 ? (
                      <CheckSquare className="w-3.5 h-3.5 text-white" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-tactical-gray" />
                    )}
                  </button>
                </th>
                <th className="p-2 border-r border-tactical-gray/30 w-12 text-center">
                  #
                </th>
                <th className="p-2 border-r border-tactical-gray/30 w-16 text-center">
                  T.Pos
                </th>
                <th className="p-2 border-r border-tactical-gray/30 w-48">
                  Team
                </th>
                {showPlayerRank && (
                  <th className="p-2 border-r border-tactical-gray/30 w-16 text-center text-tactical-green">
                    P.Pos
                  </th>
                )}
                <th className="p-2 border-r border-tactical-gray/30 w-48">
                  Player
                </th>
                <th className="p-2 w-20 text-center border-r border-tactical-gray/30">
                  Kills
                </th>
                {showAssists && (
                  <th className="p-2 w-20 text-center border-r border-tactical-gray/30">
                    Ast
                  </th>
                )}
                {showDamage && (
                  <th className="p-2 w-24 text-center border-r border-tactical-gray/30">
                    Dmg
                  </th>
                )}
                {showTime && (
                  <th className="p-2 w-20 text-center border-r border-tactical-gray/30">
                    Time
                  </th>
                )}
                <th className="p-2 w-16 text-center text-yellow-500 font-bold">
                  Adj.
                </th>
              </tr>
            </thead>
            <tbody>
              {paddingTop > 0 && (
                <tr>
                  <td
                    style={{ height: `${paddingTop}px` }}
                    colSpan={colSpanCount}
                  />
                </tr>
              )}
              {rows.slice(startIndex, endIndex).map((row, index) => {
                const idx = startIndex + index;
                return (
                  <tr
                    key={row.rowId || `row-${idx}`}
                    className={`border-b border-tactical-gray/20 group data-row-hover ${
                      selectedIndices.has(idx) ? 'bg-white/10' : ''
                    }`}
                  >
                    <td className="p-0 border-r border-tactical-gray/30 text-center sticky left-0 z-10 bg-black group-hover:bg-tactical-dark/50">
                      <button
                        type="button"
                        onClick={() => onToggleSelection(idx)}
                        className="cursor-pointer h-full w-full flex items-center justify-center py-2"
                      >
                        {selectedIndices.has(idx) ? (
                          <CheckSquare className="w-3.5 h-3.5 text-tactical-green" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-tactical-gray" />
                        )}
                      </button>
                    </td>
                    <td className="p-0 border-r border-tactical-gray/30 text-center text-tactical-gray">
                      {idx + 1}
                    </td>
                    <td className="p-0 border-r border-tactical-gray/30">
                      <input
                        value={row.rank}
                        onChange={(e) =>
                          onGridChange(idx, 'rank', e.target.value)
                        }
                        onPaste={(e) => onGridPaste(e, idx, 'rank')}
                        className="w-full bg-transparent p-2 text-white text-center focus:outline-none focus:bg-white/10"
                        placeholder="-"
                      />
                    </td>
                    <td className="p-0 border-r border-tactical-gray/30 relative">
                      <input
                        value={row.team}
                        onChange={(e) =>
                          onGridChange(idx, 'team', e.target.value)
                        }
                        onPaste={(e) => onGridPaste(e, idx, 'team')}
                        list="team-suggestions"
                        className="w-full bg-transparent p-2 text-white font-bold focus:outline-none focus:bg-white/10"
                        placeholder="Team"
                      />
                    </td>
                    {showPlayerRank && (
                      <td className="p-0 border-r border-tactical-gray/30">
                        <input
                          value={row.playerRank}
                          onChange={(e) =>
                            onGridChange(idx, 'playerRank', e.target.value)
                          }
                          onPaste={(e) => onGridPaste(e, idx, 'playerRank')}
                          className="w-full bg-transparent p-2 text-tactical-green text-center focus:outline-none focus:bg-white/10"
                          placeholder="#"
                        />
                      </td>
                    )}
                    <td className="p-0 border-r border-tactical-gray/30">
                      <input
                        value={row.player}
                        onChange={(e) =>
                          onGridChange(idx, 'player', e.target.value)
                        }
                        onPaste={(e) => onGridPaste(e, idx, 'player')}
                        list="player-suggestions"
                        className="w-full bg-transparent p-2 text-white focus:outline-none focus:bg-white/10"
                        placeholder="Player"
                      />
                    </td>
                    <td className="p-0 border-r border-tactical-gray/30">
                      <input
                        value={row.kills}
                        onChange={(e) =>
                          onGridChange(idx, 'kills', e.target.value)
                        }
                        onPaste={(e) => onGridPaste(e, idx, 'kills')}
                        className="w-full bg-transparent p-2 text-center text-white focus:outline-none focus:bg-white/10"
                        placeholder="0"
                      />
                    </td>
                    {showAssists && (
                      <td className="p-0 border-r border-tactical-gray/30">
                        <input
                          value={row.assists}
                          onChange={(e) =>
                            onGridChange(idx, 'assists', e.target.value)
                          }
                          onPaste={(e) => onGridPaste(e, idx, 'assists')}
                          className="w-full bg-transparent p-2 text-center text-white focus:outline-none focus:bg-white/10"
                          placeholder="0"
                        />
                      </td>
                    )}
                    {showDamage && (
                      <td className="p-0 border-r border-tactical-gray/30">
                        <input
                          value={row.damage}
                          onChange={(e) =>
                            onGridChange(idx, 'damage', e.target.value)
                          }
                          onPaste={(e) => onGridPaste(e, idx, 'damage')}
                          className="w-full bg-transparent p-2 text-center text-white focus:outline-none focus:bg-white/10"
                          placeholder="0"
                        />
                      </td>
                    )}
                    {showTime && (
                      <td className="p-0 border-r border-tactical-gray/30">
                        <input
                          value={row.time}
                          onChange={(e) =>
                            onGridChange(idx, 'time', e.target.value)
                          }
                          onPaste={(e) => onGridPaste(e, idx, 'time')}
                          className="w-full bg-transparent p-2 text-center text-white focus:outline-none focus:bg-white/10"
                          placeholder="00:00"
                        />
                      </td>
                    )}
                    <td className="p-0">
                      <input
                        value={row.adjustment}
                        onChange={(e) =>
                          onGridChange(idx, 'adjustment', e.target.value)
                        }
                        onPaste={(e) => onGridPaste(e, idx, 'adjustment')}
                        className="w-full bg-transparent p-2 text-center text-yellow-500 font-bold focus:outline-none focus:bg-white/10"
                        placeholder="+/-"
                      />
                    </td>
                  </tr>
                );
              })}
              {paddingBottom > 0 && (
                <tr>
                  <td
                    style={{ height: `${paddingBottom}px` }}
                    colSpan={colSpanCount}
                  />
                </tr>
              )}
            </tbody>
          </table>
          <button
            type="button"
            onClick={onAppendRows}
            className="w-full py-2 bg-tactical-dark text-tactical-light text-[10px] font-bold uppercase tracking-widest hover:bg-white/5"
          >
            + Add Rows
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onSaveMatch}
        className="w-full py-3 bg-tactical-green text-black rounded-sm text-sm font-bold uppercase tracking-wider hover:bg-white flex items-center justify-center gap-2 transition-colors"
      >
        {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />}
        <Save className="w-4 h-4" /> Save Match Data
      </button>
    </div>
  );
};
