import React, { useMemo, useRef, useState } from 'react';
import {
  Beaker,
  CheckCircle2,
  ClipboardList,
  Download,
  FileSpreadsheet,
  Link2,
  Loader2,
  Upload,
} from 'lucide-react';
import { ScoringRules } from '../../types';
import {
  convertGoogleSheetUrlToCsvUrl,
  DelimitedImportPreview,
  ParsedWorkbookSheets,
  parseSpreadsheetFile,
  summarizeDelimitedPreview,
} from '../../lib/ingestionParsers';
import { SAMPLE_MASTER_DATA } from '../../services/sampleData';
import { useFeedback } from '../FeedbackProvider';

const ImportPreviewStrip: React.FC<{
  preview: DelimitedImportPreview | null;
  hasText: boolean;
}> = ({ preview, hasText }) => {
  if (!hasText) return null;

  if (!preview) {
    return (
      <div className="bg-tactical-red/10 border border-tactical-red/30 px-3 py-2 rounded-sm text-[11px] font-mono text-tactical-red">
        No valid telemetry rows detected yet. Verify column headers or delimiter format.
      </div>
    );
  }

  return (
    <div className="bg-black/60 border border-tactical-gray px-3 py-2.5 rounded-sm space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <div className="flex items-center gap-2 text-tactical-green font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span className="tabular-nums">
            {preview.matchCount} {preview.matchCount === 1 ? 'Match' : 'Matches'} ·{' '}
            {preview.teamCount} {preview.teamCount === 1 ? 'Team' : 'Teams'} ·{' '}
            {preview.playerCount} Players
          </span>
        </div>
        <div className="text-tactical-light text-[10px]">
          {preview.hasHeader && preview.matchedColumns.length > 0
            ? `Mapped: ${preview.matchedColumns.join(', ')}`
            : 'Positional column mapping'}
        </div>
      </div>

      {preview.sampleRows.length > 0 && (
        <div className="overflow-x-auto border-t border-tactical-gray/40 pt-2">
          <table className="w-full text-left text-[10px] font-mono text-tactical-light">
            <thead>
              <tr className="text-white/70">
                <th className="pr-3 py-0.5 font-semibold">Match</th>
                <th className="pr-3 py-0.5 font-semibold">Team</th>
                <th className="pr-3 py-0.5 font-semibold">Player</th>
                <th className="pr-3 py-0.5 text-right font-semibold">Kills</th>
                <th className="py-0.5 text-right font-semibold">Damage</th>
              </tr>
            </thead>
            <tbody>
              {preview.sampleRows.map((row, idx) => (
                <tr key={idx} className="border-t border-white/5">
                  <td className="pr-3 py-0.5 text-white/80">{row.matchLabel}</td>
                  <td className="pr-3 py-0.5 text-white">{row.teamName}</td>
                  <td className="pr-3 py-0.5">{row.playerName}</td>
                  <td className="pr-3 py-0.5 text-right tabular-nums text-white">
                    {row.kills}
                  </td>
                  <td className="py-0.5 text-right tabular-nums text-white">
                    {row.damage}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

interface WorkbookSheetSelectorProps {
  workbook: ParsedWorkbookSheets | null;
  selectedSheet: string;
  onSelectSheet: (sheetName: string) => void;
}

const WorkbookSheetSelector: React.FC<WorkbookSheetSelectorProps> = ({
  workbook,
  selectedSheet,
  onSelectSheet,
}) => {
  if (!workbook || workbook.sheetNames.length <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 bg-black/50 border border-tactical-gray px-3 py-2 rounded-sm">
      <div className="flex items-center gap-2 text-[11px] font-mono text-tactical-light">
        <FileSpreadsheet className="w-3.5 h-3.5 text-tactical-green" />
        <span>Workbook Sheet:</span>
      </div>
      <select
        value={selectedSheet}
        onChange={(e) => onSelectSheet(e.target.value)}
        className="bg-black border border-tactical-gray px-2.5 py-1 text-xs font-mono text-white rounded-sm outline-none focus:border-white"
      >
        {workbook.sheetNames.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
};

interface CsvUploadPanelProps {
  activeDay: number;
  activeMatch: number;
  scoringRules?: ScoringRules;
  csvText: string;
  onCsvTextChange: (text: string) => void;
  onParse: () => void;
  onDownloadTemplate: (type: 'csv') => void;
  isProcessing: boolean;
}

export const SingleCsvPanel: React.FC<CsvUploadPanelProps> = ({
  activeDay,
  activeMatch,
  scoringRules,
  csvText,
  onCsvTextChange,
  onParse,
  onDownloadTemplate,
  isProcessing,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useFeedback();
  const [workbook, setWorkbook] = useState<ParsedWorkbookSheets | null>(null);
  const [selectedSheet, setSelectedSheet] = useState('');

  const preview = useMemo(
    () =>
      csvText.trim()
        ? summarizeDelimitedPreview(
            csvText,
            'single',
            scoringRules,
            activeDay,
            activeMatch
          )
        : null,
    [csvText, scoringRules, activeDay, activeMatch]
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      try {
        const parsed = await parseSpreadsheetFile(file);
        if (!parsed.preferredSheet || !parsed.sheets[parsed.preferredSheet]) {
          showToast('No readable worksheets found in Excel file.', 'warning');
          return;
        }
        setWorkbook(parsed);
        setSelectedSheet(parsed.preferredSheet);
        onCsvTextChange(parsed.sheets[parsed.preferredSheet]);
        showToast(
          `Loaded "${parsed.preferredSheet}" from ${file.name}.`,
          'success'
        );
      } catch {
        showToast('Failed to read Excel workbook.', 'error');
      }
      return;
    }

    setWorkbook(null);
    setSelectedSheet('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === 'string') onCsvTextChange(text);
    };
    reader.readAsText(file);
  };

  const handleSheetChange = (sheetName: string) => {
    setSelectedSheet(sheetName);
    if (workbook?.sheets[sheetName]) {
      onCsvTextChange(workbook.sheets[sheetName]);
    }
  };

  const handleClipboardPaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setWorkbook(null);
        onCsvTextChange(text);
      }
    } catch {
      showToast(
        'Clipboard access was blocked. Paste directly using Ctrl+V or Cmd+V.',
        'warning'
      );
    }
  };

  return (
    <div className="flex flex-col gap-4 h-full animate-in fade-in">
      <div className="flex flex-wrap justify-between items-center gap-3 bg-black/30 p-3 rounded-sm border border-tactical-gray/50">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="text-xs text-tactical-light">
            Target:{' '}
            <span className="text-white font-bold">
              D{activeDay} / M{activeMatch}
            </span>
          </span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-3 py-1 bg-tactical-gray text-white text-[10px] font-bold uppercase rounded-sm hover:bg-white/20 transition-colors"
          >
            <Upload className="w-3 h-3" /> Upload CSV / Excel
          </button>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".csv,.tsv,.txt,.xlsx,.xls"
            onChange={handleFileChange}
          />
        </div>
        <button
          type="button"
          onClick={() => onDownloadTemplate('csv')}
          className="text-[10px] font-bold uppercase text-tactical-light hover:text-white flex items-center gap-2"
        >
          <Download className="w-3 h-3" /> Template
        </button>
      </div>
      <div className="bg-white/10 border border-white/20 p-2 text-[10px] text-tactical-light font-mono">
        EXPECTED FORMAT: Team Rank, Team Name, Player Rank, Player Name, Damage,
        Assist, Finishes, Play Time (Mins), Manual Pts
      </div>
      <WorkbookSheetSelector
        workbook={workbook}
        selectedSheet={selectedSheet}
        onSelectSheet={handleSheetChange}
      />
      <div className="relative flex-1 flex flex-col min-h-[180px]">
        <textarea
          placeholder="Team Rank,Team Name,Player Rank,Player Name,Damage,Assist,Finishes,Play Time (Mins)"
          className="w-full flex-1 p-4 pr-32 bg-black/50 border border-tactical-gray rounded-sm font-mono text-xs text-white resize-none focus:outline-none"
          value={csvText}
          onChange={(e) => {
            setWorkbook(null);
            onCsvTextChange(e.target.value);
          }}
        />
        <button
          type="button"
          onClick={handleClipboardPaste}
          className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 bg-black/80 hover:bg-white/10 active:scale-95 border border-tactical-gray hover:border-tactical-light text-[9px] font-bold text-white uppercase tracking-wider rounded-sm transition-all z-10"
        >
          <ClipboardList className="w-3 h-3 text-tactical-green" />
          <span>Paste Clip</span>
        </button>
      </div>
      <ImportPreviewStrip preview={preview} hasText={Boolean(csvText.trim())} />
      <button
        type="button"
        onClick={onParse}
        disabled={isProcessing || !csvText.trim()}
        className="w-full py-3 bg-white text-black rounded-sm font-bold uppercase text-sm hover:bg-gray-200 disabled:opacity-50 flex justify-center items-center gap-2"
      >
        {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />} Import to Grid
      </button>
    </div>
  );
};

interface MasterCsvPanelProps {
  activeDay: number;
  activeMatch: number;
  scoringRules?: ScoringRules;
  masterCsvText: string;
  onMasterCsvTextChange: (text: string) => void;
  onParse: () => void;
  onDownloadTemplate: (type: 'master') => void;
  isProcessing: boolean;
}

export const MasterCsvPanel: React.FC<MasterCsvPanelProps> = ({
  activeDay,
  activeMatch,
  scoringRules,
  masterCsvText,
  onMasterCsvTextChange,
  onParse,
  onDownloadTemplate,
  isProcessing,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useFeedback();
  const [workbook, setWorkbook] = useState<ParsedWorkbookSheets | null>(null);
  const [selectedSheet, setSelectedSheet] = useState('');

  const preview = useMemo(
    () =>
      masterCsvText.trim()
        ? summarizeDelimitedPreview(
            masterCsvText,
            'batch',
            scoringRules,
            activeDay,
            activeMatch
          )
        : null,
    [masterCsvText, scoringRules, activeDay, activeMatch]
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      try {
        const parsed = await parseSpreadsheetFile(file);
        if (!parsed.preferredSheet || !parsed.sheets[parsed.preferredSheet]) {
          showToast('No readable worksheets found in Excel file.', 'warning');
          return;
        }
        setWorkbook(parsed);
        setSelectedSheet(parsed.preferredSheet);
        onMasterCsvTextChange(parsed.sheets[parsed.preferredSheet]);
        showToast(
          `Loaded "${parsed.preferredSheet}" from ${file.name}.`,
          'success'
        );
      } catch {
        showToast('Failed to read Excel workbook.', 'error');
      }
      return;
    }

    setWorkbook(null);
    setSelectedSheet('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === 'string') onMasterCsvTextChange(text);
    };
    reader.readAsText(file);
  };

  const handleSheetChange = (sheetName: string) => {
    setSelectedSheet(sheetName);
    if (workbook?.sheets[sheetName]) {
      onMasterCsvTextChange(workbook.sheets[sheetName]);
    }
  };

  const handleClipboardPaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setWorkbook(null);
        onMasterCsvTextChange(text);
      }
    } catch {
      showToast(
        'Clipboard access was blocked. Paste directly using Ctrl+V or Cmd+V.',
        'warning'
      );
    }
  };

  return (
    <div className="flex flex-col gap-4 h-full animate-in fade-in">
      <div className="flex flex-wrap justify-between items-center gap-3 bg-black/30 p-3 rounded-sm border border-tactical-gray/50">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex flex-col">
            <span className="text-xs font-bold text-white uppercase">
              Bulk Import Engine
            </span>
            <span className="text-[10px] text-tactical-light">
              Multi-Day, Multi-Match &amp; Master Excel Support
            </span>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-3 py-1 bg-yellow-500/20 border border-yellow-500/40 text-yellow-500 text-[10px] font-bold uppercase rounded-sm hover:bg-yellow-500/30 transition-colors"
          >
            <Upload className="w-3 h-3" /> Upload CSV / Excel
          </button>
          <button
            type="button"
            onClick={() => {
              setWorkbook(null);
              onMasterCsvTextChange(SAMPLE_MASTER_DATA);
            }}
            className="flex items-center gap-2 px-3 py-1 bg-blue-500/20 border border-blue-500/40 text-blue-500 text-[10px] font-bold uppercase rounded-sm hover:bg-blue-500/30 transition-colors"
          >
            <Beaker className="w-3 h-3" /> Load Sample
          </button>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".csv,.tsv,.txt,.xlsx,.xls"
            onChange={handleFileChange}
          />
        </div>
        <button
          type="button"
          onClick={() => onDownloadTemplate('master')}
          className="text-[10px] font-bold uppercase text-yellow-500 hover:text-white flex items-center gap-2 border border-yellow-500/20 px-2 py-1 rounded-sm"
        >
          <Download className="w-3 h-3" /> Master Template
        </button>
      </div>
      <div className="bg-yellow-500/10 border border-yellow-500/20 p-2 text-[10px] text-yellow-500 font-mono">
        FORMAT: Day, Match, Team Rank, Team Name, Player Rank, Player Name, Kills,
        Assists, Damage, Time, Manual Pts (also accepts FragLab Raw/Audit CSV &amp; .XLSX)
      </div>
      <WorkbookSheetSelector
        workbook={workbook}
        selectedSheet={selectedSheet}
        onSelectSheet={handleSheetChange}
      />
      <div className="relative flex-1 flex flex-col min-h-[180px]">
        <textarea
          placeholder="Paste Master CSV / TSV Data or upload a .csv / .xlsx workbook..."
          className="w-full flex-1 p-4 pr-32 bg-black/50 border border-tactical-gray rounded-sm font-mono text-xs text-white resize-none focus:outline-none focus:border-yellow-500"
          value={masterCsvText}
          onChange={(e) => {
            setWorkbook(null);
            onMasterCsvTextChange(e.target.value);
          }}
        />
        <button
          type="button"
          onClick={handleClipboardPaste}
          className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 bg-black/80 hover:bg-white/10 active:scale-95 border border-tactical-gray hover:border-tactical-light text-[9px] font-bold text-white uppercase tracking-wider rounded-sm transition-all z-10"
        >
          <ClipboardList className="w-3 h-3 text-yellow-500" />
          <span>Paste Clip</span>
        </button>
      </div>
      <ImportPreviewStrip
        preview={preview}
        hasText={Boolean(masterCsvText.trim())}
      />
      <button
        type="button"
        onClick={onParse}
        disabled={isProcessing || !masterCsvText.trim()}
        className="w-full py-3 bg-white text-black rounded-sm font-bold uppercase text-sm hover:bg-yellow-500 hover:text-black disabled:opacity-50 transition-colors flex justify-center items-center gap-2"
      >
        {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />} Process Bulk
        Data
      </button>
    </div>
  );
};

interface SheetsImportPanelProps {
  activeDay: number;
  activeMatch: number;
  scoringRules?: ScoringRules;
  sheetsText: string;
  onSheetsTextChange: (text: string) => void;
  onParse: () => void;
  onDownloadTemplate: (type: 'sheets') => void;
  isProcessing: boolean;
}

export const SheetsImportPanel: React.FC<SheetsImportPanelProps> = ({
  activeDay,
  activeMatch,
  scoringRules,
  sheetsText,
  onSheetsTextChange,
  onParse,
  onDownloadTemplate,
  isProcessing,
}) => {
  const { showToast } = useFeedback();
  const [sheetUrl, setSheetUrl] = useState('');
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);

  const preview = useMemo(
    () =>
      sheetsText.trim()
        ? summarizeDelimitedPreview(
            sheetsText,
            'sheets',
            scoringRules,
            activeDay,
            activeMatch
          )
        : null,
    [sheetsText, scoringRules, activeDay, activeMatch]
  );

  const handleFetchGoogleSheet = async () => {
    const csvUrl = convertGoogleSheetUrlToCsvUrl(sheetUrl);
    if (!csvUrl) {
      showToast(
        'Enter a valid Google Sheets URL (docs.google.com/spreadsheets/d/...).',
        'warning'
      );
      return;
    }

    setIsFetchingUrl(true);
    try {
      const response = await fetch(csvUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const csvText = await response.text();
      if (!csvText.trim() || csvText.trim().startsWith('<!DOCTYPE html')) {
        throw new Error('Sheet is not publicly accessible as CSV.');
      }
      onSheetsTextChange(csvText);
      showToast('Fetched telemetry from Google Sheets.', 'success');
    } catch {
      showToast(
        'Could not fetch sheet. Ensure sharing is set to "Anyone with the link can view" or copy-paste the cells directly below.',
        'warning'
      );
    } finally {
      setIsFetchingUrl(false);
    }
  };

  const handleClipboardPaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) onSheetsTextChange(text);
    } catch {
      showToast(
        'Clipboard access was blocked. Paste directly using Ctrl+V or Cmd+V.',
        'warning'
      );
    }
  };

  return (
    <div className="flex flex-col gap-4 h-full animate-in fade-in">
      <div className="flex flex-wrap justify-between items-center gap-3 bg-black/30 p-3 rounded-sm border border-tactical-gray/50">
        <div className="flex flex-col">
          <span className="text-xs font-bold text-white uppercase">
            Google Sheets Importer
          </span>
          <span className="text-[10px] text-tactical-light">
            Public Sheet URL Fetch or Direct Copy-Paste
          </span>
        </div>
        <button
          type="button"
          onClick={() => onDownloadTemplate('sheets')}
          className="text-[10px] font-bold uppercase text-green-500 hover:text-white flex items-center gap-2 border border-green-500/20 px-2 py-1 rounded-sm"
        >
          <Download className="w-3 h-3" /> Sheets Template
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Link2 className="w-3.5 h-3.5 text-green-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="url"
            value={sheetUrl}
            onChange={(e) => setSheetUrl(e.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/.../edit#gid=0 (Anyone with link)"
            className="w-full bg-black/50 border border-tactical-gray rounded-sm pl-9 pr-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-green-500"
          />
        </div>
        <button
          type="button"
          onClick={handleFetchGoogleSheet}
          disabled={isFetchingUrl || !sheetUrl.trim()}
          className="px-4 py-2 bg-green-500/15 border border-green-500/40 text-green-400 text-[10px] font-bold uppercase tracking-wider rounded-sm hover:bg-green-500 hover:text-black disabled:opacity-50 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
        >
          {isFetchingUrl && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Fetch Sheet
        </button>
      </div>

      <div className="bg-green-500/10 border border-green-500/20 p-2 text-[10px] text-green-500 font-mono">
        EXPECTED FORMAT: Match ID, Day, Team Rank, Team Name, Player Rank, Player
        Name, Damage, Assist, Finishes, Play Time (Mins), Manual Pts
      </div>
      <div className="relative flex-1 flex flex-col min-h-[160px]">
        <textarea
          placeholder="Paste data from Google Sheets here or fetch a public Sheet URL above..."
          className="w-full flex-1 p-4 pr-32 bg-black/50 border border-tactical-gray rounded-sm font-mono text-xs text-white resize-none focus:outline-none focus:border-green-500"
          value={sheetsText}
          onChange={(e) => onSheetsTextChange(e.target.value)}
        />
        <button
          type="button"
          onClick={handleClipboardPaste}
          className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 bg-black/80 hover:bg-white/10 active:scale-95 border border-tactical-gray hover:border-tactical-light text-[9px] font-bold text-white uppercase tracking-wider rounded-sm transition-all z-10"
        >
          <ClipboardList className="w-3 h-3 text-tactical-green" />
          <span>Paste Clip</span>
        </button>
      </div>
      <ImportPreviewStrip preview={preview} hasText={Boolean(sheetsText.trim())} />
      <button
        type="button"
        onClick={onParse}
        disabled={isProcessing || !sheetsText.trim()}
        className="w-full py-3 bg-white text-black rounded-sm font-bold uppercase text-sm hover:bg-green-500 hover:text-black disabled:opacity-50 transition-colors flex justify-center items-center gap-2"
      >
        {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />} Process
        Sheets Data
      </button>
    </div>
  );
};
