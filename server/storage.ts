import type { Match, League, Sport, Bet, InsertUser } from "@shared/schema";

export interface IStorage {
  // Sports & Leagues
  getSports(): Promise<Sport[]>;
  getLeagues(): Promise<League[]>;
  
  // Matches
  getMatches(filters?: { isLive?: boolean, isHighlight?: boolean, leagueId?: string }): Promise<(Match & { league: League })[]>;
  getMatch(id: string): Promise<Match | undefined>;
  
  // Bets
  createBet(bet: any): Promise<Bet>;
  getBets(): Promise<(Bet & { match: Match })[]>;
}

export class DatabaseStorage implements IStorage {
  private apiUrl = 'https://betmaster.com/api/feed/sr/matches/main/upcoming?sport_id=sr%3Asport%3A1&markets_set=main_extended&market=other';
  private laligaApiUrl = 'https://betmaster.com/api/feed/sr/matches/sport/in-tournament?markets_set=main_extended&tournament_id=626&market=other';
  private serieaApiUrl = 'https://betmaster.com/api/feed/sr/matches/sport/in-tournament?markets_set=main_extended&tournament_id=576&market=other';
  private premierApiUrl = 'https://betmaster.com/api/feed/sr/matches/sport/in-tournament?markets_set=main_extended&tournament_id=663&market=other';
  private championsApiUrl = 'https://betmaster.com/api/feed/sr/matches/sport/in-tournament?markets_set=main_extended&tournament_id=2244&market=other';

  async getSports(): Promise<Sport[]> {
    return [{ id: '1', name: 'Soccer', slug: 'soccer' }];
  }

  async getLeagues(): Promise<League[]> {
    const response = await fetch(this.apiUrl);
    const data = await response.json();
    const leaguesMap = new Map<string, League>();
    data.matches.forEach((m: any) => {
      const tournament = m.info_static.tournament;
      if (!leaguesMap.has(tournament.id)) {
        leaguesMap.set(tournament.id, {
          id: tournament.id.toString(),
          sportId: '1',
          name: tournament.name.en,
          country: m.info_static.category.name.en,
          isPopular: tournament.tags.includes('top'),
          flag: ''
        });
      }
    });
    return Array.from(leaguesMap.values());
  }

  async getMatches(filters?: { isLive?: boolean, isHighlight?: boolean, leagueId?: string, league?: string }): Promise<(Match & { league: League })[]> {
    let apiUrl = this.apiUrl;
    let leagueId = filters?.leagueId;
    
    if (filters?.league) {
      if (filters.league === 'laliga') apiUrl = this.laligaApiUrl;
      else if (filters.league === 'seriea') apiUrl = this.serieaApiUrl;
      else if (filters.league === 'premier') apiUrl = this.premierApiUrl;
      else if (filters.league === 'champions') apiUrl = this.championsApiUrl;
      else {
        // It's a league ID from popular leagues
        leagueId = filters.league;
      }
    }
    
    const response = await fetch(apiUrl);
    const data = await response.json();
    const leaguesMap = new Map<string, League>();
    data.matches.forEach((m: any) => {
      const tournament = m.info_static.tournament;
      if (!leaguesMap.has(tournament.id)) {
        leaguesMap.set(tournament.id, {
          id: tournament.id,
          sportId: '1',
          name: tournament.name.en,
          country: m.info_static.category.name.en,
          isPopular: tournament.tags.includes('top'),
          flag: ''
        });
      }
    });

    let matches = data.matches.map((m: any) => {
      const league: League = {
        id: m.info_static.tournament.id.toString(),
        sportId: '1',
        name: m.info_static.tournament.name.en,
        country: m.info_static.category.name.en,
        isPopular: m.info_static.tournament.tags.includes('top'),
        flag: ''
      };
      
      const match: Match = {
        id: m.id.toString(),
        leagueId: league.id,
        homeTeam: m.info_static.competitor_home.name.en,
        awayTeam: m.info_static.competitor_away.name.en,
        homeLogo: m.info_static.competitor_home.logo_url || '',
        awayLogo: m.info_static.competitor_away.logo_url || '',
        startTime: new Date(m.info_static.start_time),
        status: m.info_dynamic.event_status === 0 ? 'upcoming' : 'live',
        homeScore: m.info_dynamic.score?.home || 0,
        awayScore: m.info_dynamic.score?.away || 0,
        currentMinute: m.info_dynamic.clock?.match_time || '',
        odds1: m.odds?.sr1?.['3']?.['1']?.sp?._?.out?.['1']?.o || '',
        oddsX: m.odds?.sr1?.['3']?.['1']?.sp?._?.out?.['2']?.o || '',
        odds2: m.odds?.sr1?.['3']?.['1']?.sp?._?.out?.['3']?.o || '',
        handicapValue: m.odds?.sr1?.['3']?.['16']?.sp ? Object.keys(m.odds.sr1['3']['16'].sp)[0].replace('hcp=', '') : '',
        oddsHandicap1: m.odds?.sr1?.['3']?.['16']?.sp ? Object.values(m.odds.sr1['3']['16'].sp)[0].out['1714']?.o : '',
        oddsHandicap2: m.odds?.sr1?.['3']?.['16']?.sp ? Object.values(m.odds.sr1['3']['16'].sp)[0].out['1715']?.o : '',
        totalValue: m.odds?.sr1?.['3']?.['18']?.sp ? Object.keys(m.odds.sr1['3']['18'].sp)[0].replace('total=', '') : '',
        oddsOver: m.odds?.sr1?.['3']?.['18']?.sp ? Object.values(m.odds.sr1['3']['18'].sp)[0].out['12']?.o : '',
        isHighlight: false
      };
      return { ...match, league };
    });

    if (filters?.isLive) {
      matches = matches.filter(m => m.status === 'live');
    }
    if (leagueId) {
      matches = matches.filter(m => m.leagueId === leagueId);
    }

    return matches;
  }

  async getMatch(id: string): Promise<Match | undefined> {
    const matches = await this.getMatches();
    return matches.find(m => m.id === id);
  }

  async createBet(insertBet: any): Promise<Bet> {
    // For demo, just return
    return { ...insertBet, id: Date.now().toString() };
  }

  async getBets(): Promise<(Bet & { match: Match })[]> {
    // Return empty for demo
    return [];
  }
}

export const storage = new DatabaseStorage();
