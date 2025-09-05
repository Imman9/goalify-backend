const express = require('express');
const axios = require('axios');
const router = express.Router();
const { mockLiveScores, mockFixtures, mockResults } = require('../utils/mockData');

// Football API configurations
const FOOTBALL_APIS = {
  sportsmonk: {
    baseUrl: 'https://api.sportmonks.com/v3/football',
    token: process.env.SPORTSMONK_TOKEN_1,
    bearer: process.env.SPORTSMONK_BEARER
  },
  footballData: {
    baseUrl: 'https://api.football-data.org/v4',
    apiKey: process.env.FOOTBALL_DATA_API_KEY
  },
  apiFootball: {
    baseUrl: 'https://v3.football.api-sports.io',
    apiKey: process.env.API_FOOTBALL_KEY
  }
};

// Helper function for fetching data with fallback
const fetchApiData = async (res, { params, mapper, mockData, endpoint = 'matches' }) => {
  try {
    const response = await axios.get(`${FOOTBALL_APIS.footballData.baseUrl}/${endpoint}`, {
      headers: { 'X-Auth-Token': FOOTBALL_APIS.footballData.apiKey },
      params
    });
    res.json({
      success: true,
      data: response.data.matches.map(mapper),
      source: 'football-data.org'
    });
  } catch (apiError) {
    console.error(`API Error fetching ${params.status} scores:`, apiError.message);
    res.json({ success: true, data: mockData, source: 'mock' });
  }
};

// GET /api/scores/live - Get live scores
router.get('/live', async (req, res) => {
  try {
    const { date } = req.query;
    const params = { status: 'LIVE' };
    if (date) {
      params.dateFrom = date;
      params.dateTo = date;
    }

    const mapper = match => ({
      id: match.id,
      homeTeam: {
        name: match.homeTeam.name,
        logo: match.homeTeam.crest,
        score: match.score.fullTime.home
      },
      awayTeam: {
        name: match.awayTeam.name,
        logo: match.awayTeam.crest,
        score: match.score.fullTime.away
      },
      status: match.status,
      minute: match.minute,
      competition: {
        name: match.competition.name,
        logo: match.competition.emblem
      },
      kickoff: match.utcDate
    });

    await fetchApiData(res, { params, mapper, mockData: mockLiveScores });
  } catch (error) {
    console.error('Error in /live route:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch live scores' });
  }
});

// GET /api/scores/fixtures - Get upcoming fixtures
router.get('/fixtures', async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + parseInt(days));

    const params = {
      status: 'SCHEDULED',
      dateFrom: today.toISOString().split('T')[0],
      dateTo: futureDate.toISOString().split('T')[0]
    };

    const mapper = match => ({
      id: match.id,
      homeTeam: { name: match.homeTeam.name, logo: match.homeTeam.crest },
      awayTeam: { name: match.awayTeam.name, logo: match.awayTeam.crest },
      competition: { name: match.competition.name, logo: match.competition.emblem },
      kickoff: match.utcDate,
      venue: match.venue
    });

    await fetchApiData(res, { params, mapper, mockData: mockFixtures });
  } catch (error) {
    console.error('Error in /fixtures route:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch fixtures' });
  }
});

// GET /api/scores/results - Get recent results
router.get('/results', async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const today = new Date();
    const pastDate = new Date();
    pastDate.setDate(today.getDate() - parseInt(days));

    const params = {
      status: 'FINISHED',
      dateFrom: pastDate.toISOString().split('T')[0],
      dateTo: today.toISOString().split('T')[0]
    };

    const mapper = match => ({
      id: match.id,
      homeTeam: {
        name: match.homeTeam.name,
        logo: match.homeTeam.crest,
        score: match.score.fullTime.home
      },
      awayTeam: {
        name: match.awayTeam.name,
        logo: match.awayTeam.crest,
        score: match.score.fullTime.away
      },
      competition: { name: match.competition.name, logo: match.competition.emblem },
      kickoff: match.utcDate,
      status: 'FINISHED'
    });

    await fetchApiData(res, { params, mapper, mockData: mockResults });
  } catch (error) {
    console.error('Error in /results route:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch results' });
  }
});

// GET /api/scores/leagues - Get available leagues
router.get('/leagues', async (req, res) => {
  try {
    const leagues = [
      {
        id: 'PL',
        name: 'Premier League',
        country: 'England',
        logo: 'https://via.placeholder.com/50x50/3b0764/ffffff?text=PL'
      },
      {
        id: 'LL',
        name: 'La Liga',
        country: 'Spain',
        logo: 'https://via.placeholder.com/50x50/ea580c/ffffff?text=LL'
      },
      {
        id: 'SA',
        name: 'Serie A',
        country: 'Italy',
        logo: 'https://via.placeholder.com/50x50/10b981/ffffff?text=SA'
      },
      {
        id: 'BL',
        name: 'Bundesliga',
        country: 'Germany',
        logo: 'https://via.placeholder.com/50x50/000000/ffffff?text=BL'
      },
      {
        id: 'L1',
        name: 'Ligue 1',
        country: 'France',
        logo: 'https://via.placeholder.com/50x50/1d4ed8/ffffff?text=L1'
      },
      {
        id: 'CL',
        name: 'Champions League',
        country: 'Europe',
        logo: 'https://via.placeholder.com/50x50/1e40af/ffffff?text=CL'
      }
    ];

    res.json({
      success: true,
      data: leagues
    });
  } catch (error) {
    console.error('Error fetching leagues:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leagues'
    });
  }
});

module.exports = router;
