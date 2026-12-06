const express = require('express');
const cors = require('cors');
const { authRouter } = require('./routes/auth');
const { childrenRouter } = require('./routes/children');
const { eventsRouter } = require('./routes/events');
const { tasksRouter } = require('./routes/tasks');
const { observationsRouter } = require('./routes/observations');
const { documentsRouter } = require('./routes/documents');
const { statsRouter } = require('./routes/stats');
const { summariesRouter } = require('./routes/summaries');

// Builds the Express app. The database is injected so tests can use an in-memory one.
function createApp(db, { summaryAdapter } = {}) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Health check: proves the API is up and that the database answers a query.
  app.get('/api/health', (req, res) => {
    try {
      db.prepare('SELECT 1').get();
      res.json({ status: 'ok' });
    } catch (err) {
      res.status(500).json({ status: 'error' });
    }
  });

  app.use('/api/auth', authRouter(db));
  app.use('/api/children', childrenRouter(db));
  app.use('/api/children/:childId/events', eventsRouter(db));
  app.use('/api/children/:childId/tasks', tasksRouter(db));
  app.use('/api/children/:childId/observations', observationsRouter(db));
  app.use('/api/children/:childId/documents', documentsRouter(db));
  app.use('/api/children/:childId/stats', statsRouter(db));
  app.use('/api/children/:childId/summaries', summariesRouter(db, summaryAdapter));

  return app;
}

module.exports = { createApp };
