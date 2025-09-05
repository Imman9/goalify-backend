const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const { connectDB } = require('./config/database');
const newsRoutes = require('./routes/news');
const adminRoutes = require('./routes/admin');
const scoresRoutes = require('./routes/scores');
const highlightsRoutes = require('./routes/highlights');
const spacesRoutes = require('./routes/spaces');
const rssService = require('./services/rssService');
const { initializeSocket } = require('./services/socketService');
const cleanupService = require('./services/cleanupService');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});
const PORT = process.env.PORT || 3002;

// Connect to MongoDB
connectDB();

// Middleware
app.use(helmet());
app.use(compression());
app.use(morgan('combined'));
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false
}));

// Rate limiting
if (process.env.NODE_ENV === 'production') {
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.'
  });
  app.use('/api/', limiter);
}

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/api/news', newsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/scores', scoresRoutes);
app.use('/api/highlights', highlightsRoutes);
app.use('/api/spaces', spacesRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Start RSS feed updates
rssService.startScheduledUpdates();

// Start cleanup service for admin posts
cleanupService.startScheduledCleanup();

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Initialize Socket.io
initializeSocket(io);

// Make io accessible to routes
app.set('io', io);

// Start server
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Goalify Backend running on port ${PORT} in ${process.env.NODE_ENV} mode`);
});
