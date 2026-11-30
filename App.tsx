import React, { useCallback, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Database,
  History,
  Loader2,
  Lock,
  LogOut,
  Save,
  Settings,
  Swords,
  Trophy,
  Upload,
} from 'lucide-react';
import Layout from './components/Layout';
import DataInput from './components/DataInput';
import PointsTable from './components/PointsTable';
import Analytics from './components/Analytics';
import HallOfFame from './components/HallOfFame';
import Faceoff from './components/Faceoff';
import TeamProfile from './components/TeamProfile';
import PlayerProfile from './components/PlayerProfile';
import OperatorLeaderboard from './components/OperatorLeaderboard';
import CommissionerModal from './components/CommissionerModal';
import AgencySettings from './components/AgencySettings';
import WinnerShowcase from './components/WinnerShowcase';
import MVPHighlight from './components/MVPHighlight';
import DataNexus from './components/DataNexus';
import PredictionWidget from './components/PredictionWidget';
import MatchList from './components/MatchList';
import SearchBar from './components/SearchBar';
import LiveMatchLab from './components/LiveMatchLab';
import StatisticsMode from './components/StatisticsMode';
import { WorkspaceLaunchpad } from './components/WorkspaceLaunchpad';
import { GraphicStudio } from './components/studio/GraphicStudio';
import { useFeedback } from './components/FeedbackProvider';
import { getMatchId, parseBatchMasterDelimited } from './lib/ingestionParsers';
import { SAMPLE_MASTER_DATA } from './services/sampleData';
import { MatchData } from './types';
import { useTournamentWorkspace } from './lib/useTournamentWorkspace';

const App: React.FC = () => {
  const { showToast } = useFeedback();
  const dataInputSectionRef = useRef<HTMLDivElement>(null);
  const [requestedTab, setRequestedTab] = useState<
    { tab: 'csv' | 'master_csv' | 'grid' | 'sheets'; nonce: number } | undefined
  >(undefined);
  const {
    rawMatches,
    scoringRules,
    setScoringRules,
    brandingConfig,
    setBrandingConfig,
    workflowStep,
    setWorkflowStep,
    viewScope,
    setViewScope,
    activeView,
    navigateTo,
    isRulesOpen,
    setIsRulesOpen,
    isAgencyOpen,
    setIsAgencyOpen,
    isNexusOpen,
    setIsNexusOpen,
    isSnapshotMode,
    snapshotMeta,
    isLoading,
    loadingMessage,
    loadInputRef,
    currentDisplayData,
    currentFilteredMatches,
    structure,
    activeTeamData,
    activePlayerData,
    ingestionContext,
    handleLoading,
    handleDataLoaded,
    handleReset,
    handleTeamClick,
    handlePlayerClick,
    handleExportState,
    handlePublishSnapshot,
    handleLoadState,
  } = useTournamentWorkspace();

  const handleLoadDemo = useCallback(() => {
    const parsed = parseBatchMasterDelimited(SAMPLE_MASTER_DATA, scoringRules, 1, 1);
    if (!parsed) {
      showToast('Unable to parse sample tournament dataset.', 'error');
      return;
    }

    const matches: MatchData[] = [];
    Object.keys(parsed.matchesByDay)
      .map(Number)
      .sort((a, b) => a - b)
      .forEach((day) => {
        const dayMatches = parsed.matchesByDay[day] || {};
        Object.keys(dayMatches)
          .map(Number)
          .sort((a, b) => a - b)
          .forEach((matchNum) => {
            matches.push({
              id: getMatchId(day, matchNum),
              day,
              matchInDay: matchNum,
              label: `Day ${day} - Match ${matchNum}`,
              teams: dayMatches[matchNum],
              status: 'completed',
            });
          });
      });

    if (matches.length === 0) {
      showToast('Demo dataset produced no matches.', 'warning');
      return;
    }

    handleDataLoaded(matches);
    showToast(`Loaded demo tournament (${matches.length} matches across 2 days).`, 'success');
  }, [handleDataLoaded, scoringRules, showToast]);

  const handleJumpToInput = useCallback((tab: 'grid' | 'master_csv' | 'sheets') => {
    setRequestedTab({ tab, nonce: Date.now() });
    dataInputSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <div className="relative">
      <Layout
        step={workflowStep}
        onReset={handleReset}
        activeView={activeView}
        onNavigate={navigateTo}
        onOpenSettings={() => setIsAgencyOpen(true)}
        onLoadDemo={handleLoadDemo}
        search={
          <SearchBar
            teams={currentDisplayData}
            onTeamClick={handleTeamClick}
            onPlayerClick={(p, t) => handlePlayerClick(p, t, 'dashboard')}
          />
        }
      >
        {isLoading && (
          <div className="fixed inset-0 bg-tactical-black/90 backdrop-blur-md z-50 flex flex-col items-center justify-center gap-6 animate-in fade-in duration-300">
            <div className="relative">
              <Loader2 className="w-12 h-12 animate-spin text-tactical-red relative z-10" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="font-serif text-xl font-bold text-white">
                {loadingMessage}
              </h3>
              <p className="font-mono text-xs text-tactical-light uppercase tracking-widest">
                Processing Intelligence
              </p>
            </div>
          </div>
        )}

        {isSnapshotMode && snapshotMeta && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 bg-black/90 border border-tactical-red text-white px-6 py-2 rounded-full flex items-center gap-4 shadow-2xl animate-in slide-in-from-top-4">
            <History className="w-4 h-4 text-tactical-red" />
            <div className="flex flex-col">
              <span className="text-xs font-bold uppercase tracking-widest text-tactical-red">
                Archive Mode Active
              </span>
              <span className="text-[10px] text-tactical-light font-mono">
                Snapshot: {new Date(snapshotMeta.timestamp).toLocaleString()} • ID:{' '}
                {snapshotMeta.hash}
              </span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="ml-2 p-1.5 hover:bg-tactical-red hover:text-white rounded-full transition-colors text-tactical-light"
              title="Exit Archive Mode"
            >
              <LogOut className="w-3 h-3" />
            </button>
          </div>
        )}

        <CommissionerModal
          isOpen={isRulesOpen}
          onClose={() => setIsRulesOpen(false)}
          currentRules={scoringRules}
          onSave={setScoringRules}
        />

        <AgencySettings
          isOpen={isAgencyOpen}
          onClose={() => setIsAgencyOpen(false)}
          config={brandingConfig}
          onSave={setBrandingConfig}
          teams={currentDisplayData}
        />

        <DataNexus
          isOpen={isNexusOpen}
          onClose={() => setIsNexusOpen(false)}
          data={currentDisplayData}
          matches={currentFilteredMatches}
          branding={brandingConfig}
          scopeLabel={
            viewScope.type === 'tournament'
              ? 'Full Tournament'
              : viewScope.type === 'day'
              ? `Day ${viewScope.day}`
              : `Match ${viewScope.matchId.toUpperCase()}`
          }
        />

        {workflowStep === 'ingestion' && (
          <div className="flex flex-col items-center w-full max-w-5xl mx-auto">
            <input
              type="file"
              ref={loadInputRef}
              className="hidden"
              accept=".json,.fraglab-workspace,application/json"
              onChange={handleLoadState}
            />

            {rawMatches.length === 0 ? (
              <WorkspaceLaunchpad
                orgName={brandingConfig.orgName}
                onLoadDemo={handleLoadDemo}
                onJumpToInput={handleJumpToInput}
                onLoadWorkspace={() => loadInputRef.current?.click()}
              />
            ) : (
              <div className="w-full mb-6 bg-[#111114] border border-white/10 rounded-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-white tracking-tight">
                    Edit Tournament Source
                  </h2>
                  <p className="text-xs font-mono text-zinc-400 mt-0.5 tabular-nums">
                    {rawMatches.length} {rawMatches.length === 1 ? 'match' : 'matches'} loaded · {brandingConfig.orgName}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWorkflowStep('analysis')}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-black rounded-sm text-xs font-semibold hover:bg-zinc-200 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Standings
                  </button>
                  <button
                    type="button"
                    onClick={handleExportState}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-sm text-xs font-medium text-zinc-200 hover:text-white hover:border-white/25 transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Work
                  </button>
                  <button
                    type="button"
                    onClick={handlePublishSnapshot}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-red-500/30 text-red-400 rounded-sm text-xs font-medium hover:bg-red-500/15 transition-colors"
                    title="Export Read-Only Snapshot"
                  >
                    <History className="w-3.5 h-3.5" /> Snapshot
                  </button>
                  <button
                    type="button"
                    onClick={() => loadInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-sm text-xs font-medium text-zinc-200 hover:text-white hover:border-white/25 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" /> Load File
                  </button>
                </div>
              </div>
            )}

            <div ref={dataInputSectionRef} className="w-full scroll-mt-20">
              <DataInput
                initialData={rawMatches}
                onDataLoaded={handleDataLoaded}
                onLoading={handleLoading}
                initialDay={ingestionContext.day}
                initialMatch={ingestionContext.match}
                readOnly={isSnapshotMode}
                scoringRules={scoringRules}
                requestedTab={requestedTab}
              />
            </div>
          </div>
        )}

        {workflowStep === 'analysis' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            {activeView.type !== 'studio' && (
            <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2.5 tracking-tight">
                  {viewScope.type === 'tournament' && (
                    <>
                      <Trophy className="w-5 h-5 text-amber-400" /> Full Event Standings
                    </>
                  )}
                  {viewScope.type === 'day' && (
                    <>
                      <Calendar className="w-5 h-5 text-tactical-red" /> Day{' '}
                      {viewScope.day} Summary
                    </>
                  )}
                  {viewScope.type === 'match' && (
                    <>
                      <Swords className="w-5 h-5 text-zinc-300" /> Match{' '}
                      {viewScope.matchId} Results
                    </>
                  )}
                  {isSnapshotMode && (
                    <span className="ml-2 text-[11px] bg-tactical-red text-white px-2 py-0.5 rounded-sm uppercase tracking-wider font-semibold">
                      Archive
                    </span>
                  )}
                </h2>
                <p className="text-xs text-zinc-400 font-mono mt-1 tabular-nums">
                  {currentDisplayData.length} Teams ·{' '}
                  {viewScope.type === 'tournament'
                    ? 'Cumulative Event Data'
                    : viewScope.type === 'day'
                    ? 'Day Aggregation'
                    : 'Single Match Scoreboard'}
                </p>
              </div>

              <div className="flex flex-col gap-3 xl:items-end">
                <div className="flex items-center gap-1 bg-[#111114] border border-white/10 rounded-sm p-1 self-start xl:self-end overflow-x-auto max-w-full">
                  <button
                    type="button"
                    onClick={() => setViewScope({ type: 'tournament' })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                      viewScope.type === 'tournament'
                        ? 'bg-white text-black'
                        : 'text-zinc-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Trophy className="w-3 h-3" /> All
                  </button>
                  <div className="w-px h-5 bg-white/10 mx-0.5" />
                  {structure.days.map((d) => (
                    <button
                      type="button"
                      key={d}
                      onClick={() => setViewScope({ type: 'day', day: d })}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                        viewScope.type === 'day' && viewScope.day === d
                          ? 'bg-tactical-red text-white'
                          : 'text-zinc-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <Calendar className="w-3 h-3" /> Day {d}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWorkflowStep('ingestion')}
                    className={`flex items-center gap-1.5 text-xs font-medium transition-colors px-3 py-1.5 rounded-sm border bg-[#111114] border-white/10 text-zinc-300 hover:text-white hover:border-white/25 ${
                      isSnapshotMode ? 'opacity-50 pointer-events-none' : ''
                    }`}
                    title={
                      isSnapshotMode
                        ? 'Editing disabled in Archive Mode'
                        : 'Edit Match Data'
                    }
                  >
                    {isSnapshotMode ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    Edit Source
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsRulesOpen(true)}
                    disabled={isSnapshotMode}
                    className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-sm border bg-[#111114] border-white/10 text-zinc-300 hover:text-white hover:border-white/25 transition-colors ${
                      isSnapshotMode ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <Settings className="w-3.5 h-3.5" /> Rules
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAgencyOpen(true)}
                    disabled={isSnapshotMode}
                    className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-sm border bg-[#111114] border-white/10 text-zinc-300 hover:text-white hover:border-white/25 transition-colors ${
                      isSnapshotMode ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" /> Agency
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsNexusOpen(true)}
                    title="Open Data Nexus (Excel/CSV Exports)"
                    className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-sm border bg-[#111114] border-white/10 text-white hover:border-white/25 hover:bg-white/5 transition-colors"
                  >
                    <Database className="w-3.5 h-3.5" /> Export Data
                  </button>
                </div>
              </div>
            </div>
            )}

            {activeView.type === 'dashboard' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="md:col-span-2">
                    <WinnerShowcase
                      data={currentDisplayData}
                      onTeamClick={handleTeamClick}
                    />
                  </div>
                  <div className="md:col-span-1">
                    <MVPHighlight
                      data={currentDisplayData}
                      onPlayerClick={(p, t) =>
                        handlePlayerClick(p, t, 'dashboard')
                      }
                      scoringRules={scoringRules}
                      onOpenStudio={() =>
                        navigateTo({
                          type: 'studio',
                          initialTemplate: 'mvp',
                        })
                      }
                    />
                  </div>
                </div>

                <HallOfFame
                  data={currentDisplayData}
                  onPlayerClick={(p, t) => handlePlayerClick(p, t, 'dashboard')}
                />

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                  <div className="xl:col-span-2 space-y-8">
                    <MatchList
                      matches={currentFilteredMatches}
                      activeMatchId={
                        viewScope.type === 'match'
                          ? viewScope.matchId
                          : undefined
                      }
                      onMatchClick={(matchId) =>
                        setViewScope({ type: 'match', matchId })
                      }
                    />

                    <Analytics
                      data={currentDisplayData}
                      onPlayerClick={(p) =>
                        handlePlayerClick(p, undefined, 'dashboard')
                      }
                    />
                  </div>
                  <div className="xl:col-span-1">
                    <Faceoff
                      data={currentDisplayData}
                      onOpenStudio={(teamA, teamB) =>
                        navigateTo({
                          type: 'studio',
                          initialTemplate: 'faceoff',
                          focusTeamA: teamA,
                          focusTeamB: teamB,
                        })
                      }
                    />
                    {viewScope.type === 'tournament' && (
                      <PredictionWidget data={currentDisplayData} />
                    )}
                  </div>
                </div>

                <PointsTable
                  data={currentDisplayData}
                  onTeamClick={handleTeamClick}
                  onPlayerClick={(p) =>
                    handlePlayerClick(p, undefined, 'dashboard')
                  }
                  scoringRules={scoringRules}
                  onOpenStudio={() =>
                    navigateTo({
                      type: 'studio',
                      initialTemplate: 'standings',
                    })
                  }
                />

                <div className="mt-12">
                  <OperatorLeaderboard
                    data={currentDisplayData}
                    onPlayerClick={(p, t) =>
                      handlePlayerClick(p, t, 'dashboard')
                    }
                    scoringRules={scoringRules}
                  />
                </div>
              </motion.div>
            )}

            {activeView.type === 'team' && activeTeamData && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.2 }}
              >
                <TeamProfile
                  team={activeTeamData}
                  onBack={() => navigateTo({ type: 'dashboard' })}
                  onPlayerClick={(p) => handlePlayerClick(p, undefined, 'team')}
                  scoringRules={scoringRules}
                  onOpenStudio={() =>
                    navigateTo({
                      type: 'studio',
                      initialTemplate: 'team-spotlight',
                      focusTeamA: activeTeamData.name,
                    })
                  }
                />
              </motion.div>
            )}

            {activeView.type === 'player' &&
              activePlayerData &&
              activeTeamData && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2 }}
                >
                  <PlayerProfile
                    player={activePlayerData}
                    team={activeTeamData}
                    onBack={() => {
                      if (activeView.from === 'team') {
                        navigateTo({
                          type: 'team',
                          teamName: activeTeamData.name,
                        });
                      } else {
                        navigateTo({ type: 'dashboard' });
                      }
                    }}
                    scoringRules={scoringRules}
                    onOpenStudio={() =>
                      navigateTo({
                        type: 'studio',
                        initialTemplate: 'player-spotlight',
                        focusTeamA: activeTeamData.name,
                        focusPlayer: activePlayerData.playerName,
                      })
                    }
                  />
                </motion.div>
              )}

            {activeView.type === 'statistics' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.2 }}
                className="relative z-10 min-h-screen bg-black pt-4 px-4"
              >
                <StatisticsMode
                  data={currentDisplayData}
                  rawMatches={rawMatches}
                />
              </motion.div>
            )}

            {activeView.type === 'live-lab' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.2 }}
                className="relative z-10 min-h-screen bg-black pt-4"
              >
                <LiveMatchLab
                  branding={brandingConfig}
                  currentTeams={currentDisplayData}
                  scoringRules={scoringRules}
                />
              </motion.div>
            )}

            {activeView.type === 'studio' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.2 }}
              >
                <GraphicStudio
                  teams={currentDisplayData}
                  branding={brandingConfig}
                  scoringRules={scoringRules}
                  viewScope={viewScope}
                  days={structure.days}
                  onScopeChange={setViewScope}
                  launchContext={{
                    initialTemplate: activeView.initialTemplate,
                    focusTeamA: activeView.focusTeamA,
                    focusTeamB: activeView.focusTeamB,
                    focusPlayer: activeView.focusPlayer,
                  }}
                  onOpenAgencySettings={() => setIsAgencyOpen(true)}
                  onEditSource={() => setWorkflowStep('ingestion')}
                  onLoadDemo={handleLoadDemo}
                />
              </motion.div>
            )}
          </div>
        )}
      </Layout>
    </div>
  );
};

export default App;
