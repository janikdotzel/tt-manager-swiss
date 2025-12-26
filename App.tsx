
import React, { useState, useEffect, useRef } from 'react';
import { Player, Match, Round, Tournament, TournamentStatus } from './types';
import { calculateStandings, generateNextRound } from './services/tournamentService';
import { GoogleGenAI } from "@google/genai";
import { 
  Plus, Users, Trophy, ChevronRight, Trash2, 
  Play, LayoutGrid, Settings2, BarChart3, 
  UserPlus, CheckCircle2, RotateCcw,
  Swords, Hash, Download, Upload, FileJson, 
  FileSpreadsheet, Sparkles, Loader2, X
} from 'lucide-react';

/**
 * SHADCN-LIKE COMPONENTS
 */

const Card: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className = "" }) => (
  <div className={`bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden ${className}`}>
    {children}
  </div>
);

const CardHeader: React.FC<{ title: string, description?: string, icon?: any }> = ({ title, description, icon: Icon }) => (
  <div className="px-6 py-4 border-b border-slate-100 flex items-start gap-4">
    {Icon && (
      <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
        <Icon className="w-5 h-5 text-slate-600" />
      </div>
    )}
    <div>
      <h3 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-0.5">{description}</p>}
    </div>
  </div>
);

const Button: React.FC<{ 
  children: React.ReactNode, 
  onClick?: () => void, 
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive', 
  className?: string,
  disabled?: boolean,
  type?: "button" | "submit" | "reset"
}> = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className = "", 
  disabled = false,
  type = "button"
}) => {
  const variants = {
    primary: "bg-slate-900 text-white hover:bg-slate-800",
    secondary: "bg-slate-100 text-slate-900 hover:bg-slate-200",
    outline: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
    ghost: "bg-transparent text-slate-600 hover:bg-slate-100",
    destructive: "bg-red-500 text-white hover:bg-red-600"
  };
  return (
    <button 
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:pointer-events-none disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input 
    {...props}
    className={`flex h-9 w-full rounded-md border border-slate-200 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 ${props.className}`}
  />
);

const Badge: React.FC<{ children: React.ReactNode, variant?: 'default' | 'success' | 'warning' | 'outline', className?: string }> = ({ children, variant = 'default', className = "" }) => {
  const variants = {
    default: "bg-slate-100 text-slate-800 border-transparent",
    success: "bg-emerald-50 text-emerald-700 border-emerald-100",
    warning: "bg-amber-50 text-amber-700 border-amber-100",
    outline: "bg-transparent text-slate-600 border-slate-200"
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

/**
 * MAIN APP
 */

const App: React.FC = () => {
  const [tournament, setTournament] = useState<Tournament>(() => {
    const saved = localStorage.getItem('tt-tournament');
    return saved ? JSON.parse(saved) : {
      name: "New Tournament",
      players: [],
      rounds: [],
      status: TournamentStatus.SETUP,
      maxRounds: 6,
      currentRoundIndex: -1,
    };
  });

  const [activeTab, setActiveTab] = useState<'SETUP' | 'PLAYERS' | 'ROUNDS' | 'STANDINGS'>('SETUP');
  const [newPlayerName, setNewPlayerName] = useState('');
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Persist to local storage
  useEffect(() => {
    localStorage.setItem('tt-tournament', JSON.stringify(tournament));
  }, [tournament]);

  // Update standings whenever rounds change
  useEffect(() => {
    if (tournament.rounds.length > 0) {
      const updatedPlayers = calculateStandings(tournament.players, tournament.rounds);
      setTournament(prev => ({ ...prev, players: updatedPlayers }));
    }
  }, [tournament.rounds]);

  const addPlayer = () => {
    if (!newPlayerName.trim()) return;
    const newPlayer: Player = {
      id: Math.random().toString(36).substr(2, 9),
      name: newPlayerName.trim(),
      points: 0,
      buchholz: 0,
      setsWon: 0,
      setsLost: 0,
      playedOpponents: [],
      hadBye: false
    };
    setTournament(prev => ({
      ...prev,
      players: [...prev.players, newPlayer]
    }));
    setNewPlayerName('');
  };

  const removePlayer = (id: string) => {
    setTournament(prev => ({
      ...prev,
      players: prev.players.filter(p => p.id !== id)
    }));
  };

  const startTournament = () => {
    if (tournament.players.length < 2) return;
    const firstRound = generateNextRound(tournament.players, []);
    setTournament(prev => ({
      ...prev,
      status: TournamentStatus.IN_PROGRESS,
      rounds: [firstRound],
      currentRoundIndex: 0
    }));
    setActiveTab('ROUNDS');
  };

  const updateMatchResult = (roundId: number, matchId: string, p1Sets: number, p2Sets: number) => {
    setTournament(prev => ({
      ...prev,
      rounds: prev.rounds.map(r => {
        if (r.id !== roundId) return r;
        return {
          ...r,
          matches: r.matches.map(m => {
            if (m.id !== matchId) return m;
            return { ...m, player1Sets: p1Sets, player2Sets: p2Sets, isCompleted: true };
          })
        };
      })
    }));
  };

  const advanceRound = () => {
    const currentRound = tournament.rounds[tournament.currentRoundIndex];
    if (!currentRound.matches.every(m => m.isCompleted)) return;

    if (tournament.rounds.length >= tournament.maxRounds) {
      setTournament(prev => ({ ...prev, status: TournamentStatus.FINISHED }));
      setActiveTab('STANDINGS');
      return;
    }

    const nextRound = generateNextRound(tournament.players, tournament.rounds);
    setTournament(prev => ({
      ...prev,
      rounds: [...prev.rounds, nextRound],
      currentRoundIndex: prev.currentRoundIndex + 1
    }));
  };

  const resetTournament = () => {
    if (confirm("Reset everything? All scores and pairings will be lost.")) {
      localStorage.removeItem('tt-tournament');
      setTournament({
        name: "New Tournament",
        players: [],
        rounds: [],
        status: TournamentStatus.SETUP,
        maxRounds: 6,
        currentRoundIndex: -1,
      });
      setActiveTab('SETUP');
    }
  };

  const exportToJson = () => {
    const dataStr = JSON.stringify(tournament, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = `${tournament.name.replace(/\s+/g, '_')}_data.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const importFromJson = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        // Basic validation
        if (json.players && Array.isArray(json.players)) {
          setTournament(json);
          alert("Tournament successfully loaded!");
        } else {
          alert("Invalid tournament file format.");
        }
      } catch (err) {
        alert("Error reading file. Make sure it is a valid JSON tournament export.");
      }
    };
    reader.readAsText(file);
  };

  const exportToCsv = () => {
    const headers = ["Rank", "Name", "Points", "Buchholz", "Sets Won", "Sets Lost", "Set Diff"];
    const rows = tournament.players.map((p, idx) => [
      idx + 1,
      p.name,
      p.points,
      p.buchholz,
      p.setsWon,
      p.setsLost,
      p.setsWon - p.setsLost
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + headers.join(",") + "\n"
      + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${tournament.name.replace(/\s+/g, '_')}_rankings.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const generateAiSummary = async () => {
    setIsGeneratingAi(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Act as a professional sports journalist. Summarize the following Table Tennis tournament results. 
      Mention the winner and top 3 players. Use an exciting, formal tone.
      
      Tournament Name: ${tournament.name}
      Rounds Completed: ${tournament.rounds.length}
      
      Standings:
      ${tournament.players.map((p, idx) => `${idx + 1}. ${p.name} - ${p.points}pts, Buchholz: ${p.buchholz}, Sets: ${p.setsWon}-${p.setsLost}`).join('\n')}
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });
      
      setAiReport(response.text || "Failed to generate report.");
    } catch (error) {
      console.error(error);
      setAiReport("Error generating AI summary. Please check your connection.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const renderSetup = () => (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <Card>
        <CardHeader 
          title="Tournament Configuration" 
          description="Basic settings for your competition."
          icon={Settings2}
        />
        <div className="p-6 space-y-6">
          <div className="space-y-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium leading-none">Tournament Name</label>
              <Input 
                value={tournament.name}
                onChange={(e) => setTournament(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Winter Open 2024"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium leading-none">Number of Rounds</label>
              <Input 
                type="number" 
                min="1" 
                max="10"
                value={tournament.maxRounds}
                onChange={(e) => setTournament(prev => ({ ...prev, maxRounds: parseInt(e.target.value) || 1 }))}
              />
              <p className="text-[0.8rem] text-slate-500">Swiss system usually needs log2(Players) rounds for a clear winner.</p>
            </div>
          </div>
          <Button 
            onClick={() => setActiveTab('PLAYERS')}
            className="w-full h-11"
          >
            Manage Players <ChevronRight className="ml-2 w-4 h-4" />
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader 
          title="Data Management" 
          description="Save or load tournament progress."
          icon={FileJson}
        />
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Button variant="outline" onClick={exportToJson} className="w-full">
            <Download className="w-4 h-4 mr-2" /> Export JSON
          </Button>
          <div className="relative">
            <input 
              type="file" 
              accept=".json" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={importFromJson} 
            />
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="w-full">
              <Upload className="w-4 h-4 mr-2" /> Import JSON
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );

  const renderPlayers = () => (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <Card>
        <CardHeader 
          title="Player Roster" 
          description="Add participants to the tournament."
          icon={Users}
        />
        <div className="p-6">
          <div className="flex gap-2">
            <Input 
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
              placeholder="Full name..."
              className="flex-1"
            />
            <Button onClick={addPlayer}>
              <UserPlus className="w-4 h-4 mr-2" /> Add
            </Button>
          </div>
        </div>
        
        <div className="border-t border-slate-100">
          {tournament.players.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="w-10 h-10 text-slate-200 mx-auto mb-3" />
              <p className="text-sm text-slate-500 font-medium">No players registered yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {tournament.players.map((player, idx) => (
                <div key={player.id} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50/50 group transition-colors">
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-mono text-slate-400 bg-slate-100 w-6 h-6 rounded flex items-center justify-center">{idx + 1}</span>
                    <span className="font-medium text-slate-900">{player.name}</span>
                  </div>
                  {tournament.status === TournamentStatus.SETUP && (
                    <button 
                      onClick={() => removePlayer(player.id)}
                      className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        
        {tournament.status === TournamentStatus.SETUP && tournament.players.length >= 2 && (
          <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
            <Button variant="primary" onClick={startTournament} className="h-10 px-8">
              <Play className="w-4 h-4 mr-2" /> Start Tournament
            </Button>
          </div>
        )}
      </Card>
    </div>
  );

  const renderRounds = () => {
    if (tournament.rounds.length === 0) return (
      <div className="text-center py-24 animate-in fade-in duration-500">
        <Swords className="w-16 h-16 text-slate-100 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-slate-900">Battle not started</h3>
        <p className="text-slate-500">Go to Players and click 'Start Tournament'</p>
      </div>
    );

    const currentRound = tournament.rounds[tournament.currentRoundIndex];
    const isAllCompleted = currentRound.matches.every(m => m.isCompleted);
    
    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Round {currentRound.id} <span className="text-slate-400">/ {tournament.maxRounds}</span></h2>
            <p className="text-sm text-slate-500">Enter game scores to update the live standings.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setActiveTab('STANDINGS')}>
              <BarChart3 className="w-4 h-4 mr-2" /> Standings
            </Button>
            {tournament.status !== TournamentStatus.FINISHED && (
              <Button disabled={!isAllCompleted} onClick={advanceRound}>
                {tournament.currentRoundIndex === tournament.maxRounds - 1 ? 'Finish Tournament' : 'Next Round'}
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {currentRound.matches.map(match => {
            const p1 = tournament.players.find(p => p.id === match.player1Id);
            const p2 = tournament.players.find(p => p.id === match.player2Id);
            
            return (
              <Card key={match.id} className={`${match.isCompleted ? 'border-emerald-100' : ''}`}>
                <div className="p-6">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex-1 space-y-1">
                      <div className="text-sm font-semibold uppercase tracking-wider text-slate-400">Player 1</div>
                      <div className="text-base font-bold text-slate-900 truncate">{p1?.name}</div>
                    </div>
                    <div className="px-4 text-[10px] font-black text-slate-200 uppercase">VS</div>
                    <div className="flex-1 text-right space-y-1">
                      <div className="text-sm font-semibold uppercase tracking-wider text-slate-400">Player 2</div>
                      <div className="text-base font-bold text-slate-900 truncate">
                        {p2 ? p2.name : <Badge variant="success">BYE</Badge>}
                      </div>
                    </div>
                  </div>

                  {match.player2Id ? (
                    <div className="flex items-center justify-center gap-6">
                      <div className="relative">
                        <Input 
                          type="number" 
                          value={match.player1Sets}
                          onChange={(e) => updateMatchResult(currentRound.id, match.id, parseInt(e.target.value) || 0, match.player2Sets)}
                          className="w-20 h-14 text-center text-2xl font-bold rounded-xl"
                        />
                        {match.isCompleted && match.player1Sets > match.player2Sets && (
                          <div className="absolute -top-2 -left-2 bg-emerald-500 text-white rounded-full p-1 border-2 border-white">
                            <CheckCircle2 className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                      <div className="h-0.5 w-4 bg-slate-200 rounded-full"></div>
                      <div className="relative">
                        <Input 
                          type="number" 
                          value={match.player2Sets}
                          onChange={(e) => updateMatchResult(currentRound.id, match.id, match.player1Sets, parseInt(e.target.value) || 0)}
                          className="w-20 h-14 text-center text-2xl font-bold rounded-xl"
                        />
                         {match.isCompleted && match.player2Sets > match.player1Sets && (
                          <div className="absolute -top-2 -right-2 bg-emerald-500 text-white rounded-full p-1 border-2 border-white">
                            <CheckCircle2 className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 py-3 rounded-lg flex items-center justify-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4" /> Automatic 3-0 Win
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  };

  const renderStandings = () => (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Ranking Board</h2>
          <p className="text-sm text-slate-500">Swiss standings calculated by points and Buchholz score.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={exportToCsv} className="h-9">
            <FileSpreadsheet className="w-4 h-4 mr-2 text-emerald-600" /> Export CSV
          </Button>
          <Button variant="primary" size="sm" onClick={generateAiSummary} disabled={isGeneratingAi} className="h-9 bg-indigo-600 hover:bg-indigo-700 border-none">
            {isGeneratingAi ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />} 
            AI Summary
          </Button>
          {tournament.status === TournamentStatus.FINISHED && (
            <Badge variant="success" className="h-6">Final Results</Badge>
          )}
        </div>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-left font-semibold text-slate-900 w-16">Rank</th>
              <th className="px-6 py-4 text-left font-semibold text-slate-900">Player</th>
              <th className="px-6 py-4 text-center font-semibold text-slate-900">Points</th>
              <th className="px-6 py-4 text-center font-semibold text-slate-900 hidden sm:table-cell">Buchholz</th>
              <th className="px-6 py-4 text-center font-semibold text-slate-900">Sets</th>
              <th className="px-6 py-4 text-right font-semibold text-slate-900">Diff</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tournament.players.map((player, idx) => (
              <tr key={player.id} className={`${idx === 0 ? 'bg-amber-50/20' : ''} hover:bg-slate-50/50 transition-colors`}>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 font-bold text-slate-900">
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                  </div>
                </td>
                <td className="px-6 py-4 font-semibold text-slate-900">{player.name}</td>
                <td className="px-6 py-4 text-center font-bold text-slate-950">{player.points}</td>
                <td className="px-6 py-4 text-center text-slate-500 hidden sm:table-cell">{player.buchholz}</td>
                <td className="px-6 py-4 text-center text-slate-500 tabular-nums">
                  {player.setsWon} - {player.setsLost}
                </td>
                <td className="px-6 py-4 text-right">
                  <Badge variant={(player.setsWon - player.setsLost) >= 0 ? 'success' : 'outline'}>
                    {(player.setsWon - player.setsLost) > 0 ? `+${player.setsWon - player.setsLost}` : player.setsWon - player.setsLost}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      
      {aiReport && (
        <Card className="border-indigo-100 bg-indigo-50/30">
          <div className="p-6 relative">
            <button 
              onClick={() => setAiReport(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <h3 className="font-bold text-indigo-900">AI Tournament Commentary</h3>
            </div>
            <div className="prose prose-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {aiReport}
            </div>
          </div>
        </Card>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/30">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center">
              <Swords className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">TT Manager</h1>
          </div>
          <div className="flex items-center gap-2">
             <Button variant="ghost" onClick={resetTournament} className="text-xs">
              <RotateCcw className="w-3.5 h-3.5 mr-2" /> Reset
            </Button>
          </div>
        </div>
      </header>

      {/* Tabs / Nav */}
      <div className="max-w-6xl mx-auto px-4 pt-8">
        <div className="flex items-center justify-start border-b border-slate-200 overflow-x-auto no-scrollbar mb-8">
          {[
            { id: 'SETUP', label: 'Setup', icon: Settings2 },
            { id: 'PLAYERS', label: 'Players', icon: Users },
            { id: 'ROUNDS', label: 'Matches', icon: Swords },
            { id: 'STANDINGS', label: 'Rankings', icon: Trophy }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-all relative whitespace-nowrap ${
                activeTab === tab.id 
                  ? 'text-slate-950' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-slate-950' : 'text-slate-400'}`} />
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-950 rounded-full" />
              )}
            </button>
          ))}
        </div>

        {/* Dynamic Content Area */}
        <main className="pb-24">
          {activeTab === 'SETUP' && renderSetup()}
          {activeTab === 'PLAYERS' && renderPlayers()}
          {activeTab === 'ROUNDS' && renderRounds()}
          {activeTab === 'STANDINGS' && renderStandings()}
        </main>
      </div>

      {/* Footer / Credits */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-slate-200 py-3 text-center">
        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
          {tournament.name} • Swiss Pairing Protocol Active
        </p>
      </footer>
    </div>
  );
};

export default App;
