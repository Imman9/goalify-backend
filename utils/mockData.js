const mockLiveScores = [
  {
    id: 'mock_1',
    homeTeam: {
      name: 'Manchester United',
      logo: 'https://via.placeholder.com/50x50/dc2626/ffffff?text=MU',
      score: 2
    },
    awayTeam: {
      name: 'Liverpool',
      logo: 'https://via.placeholder.com/50x50/dc2626/ffffff?text=LIV',
      score: 1
    },
    status: 'LIVE',
    minute: 78,
    competition: {
      name: 'Premier League',
      logo: 'https://via.placeholder.com/50x50/3b0764/ffffff?text=PL'
    },
    kickoff: new Date().toISOString()
  },
  {
    id: 'mock_2',
    homeTeam: {
      name: 'Real Madrid',
      logo: 'https://via.placeholder.com/50x50/ffffff/000000?text=RM',
      score: 0
    },
    awayTeam: {
      name: 'Barcelona',
      logo: 'https://via.placeholder.com/50x50/1d4ed8/ffffff?text=FCB',
      score: 0
    },
    status: 'LIVE',
    minute: 34,
    competition: {
      name: 'La Liga',
      logo: 'https://via.placeholder.com/50x50/ea580c/ffffff?text=LL'
    },
    kickoff: new Date().toISOString()
  }
];

const mockFixtures = [
  {
    id: 'fixture_1',
    homeTeam: {
      name: 'Chelsea',
      logo: 'https://via.placeholder.com/50x50/1d4ed8/ffffff?text=CHE'
    },
    awayTeam: {
      name: 'Arsenal',
      logo: 'https://via.placeholder.com/50x50/dc2626/ffffff?text=ARS'
    },
    competition: {
      name: 'Premier League',
      logo: 'https://via.placeholder.com/50x50/3b0764/ffffff?text=PL'
    },
    kickoff: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    venue: 'Stamford Bridge'
  },
  {
    id: 'fixture_2',
    homeTeam: {
      name: 'Bayern Munich',
      logo: 'https://via.placeholder.com/50x50/dc2626/ffffff?text=FCB'
    },
    awayTeam: {
      name: 'Borussia Dortmund',
      logo: 'https://via.placeholder.com/50x50/facc15/000000?text=BVB'
    },
    competition: {
      name: 'Bundesliga',
      logo: 'https://via.placeholder.com/50x50/000000/ffffff?text=BL'
    },
    kickoff: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    venue: 'Allianz Arena'
  }
];

const mockResults = [
  {
    id: 'result_1',
    homeTeam: {
      name: 'Manchester City',
      logo: 'https://via.placeholder.com/50x50/6bb6ff/ffffff?text=MCI',
      score: 3
    },
    awayTeam: {
      name: 'Tottenham',
      logo: 'https://via.placeholder.com/50x50/ffffff/000000?text=TOT',
      score: 1
    },
    competition: {
      name: 'Premier League',
      logo: 'https://via.placeholder.com/50x50/3b0764/ffffff?text=PL'
    },
    kickoff: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    status: 'FINISHED'
  },
  {
    id: 'result_2',
    homeTeam: {
      name: 'PSG',
      logo: 'https://via.placeholder.com/50x50/1d4ed8/ffffff?text=PSG',
      score: 2
    },
    awayTeam: {
      name: 'Marseille',
      logo: 'https://via.placeholder.com/50x50/ffffff/1d4ed8?text=OM',
      score: 0
    },
    competition: {
      name: 'Ligue 1',
      logo: 'https://via.placeholder.com/50x50/000000/ffffff?text=L1'
    },
    kickoff: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    status: 'FINISHED'
  }
];

module.exports = { mockLiveScores, mockFixtures, mockResults };
