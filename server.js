const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json()); // Allow JSON body parsing for API endpoint

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 4000;

// Reusable log broadcaster
const broadcastLog = (data) => {
  const logData = {
    type: data.type || 'info', 
    message: data.message || 'Empty log message',
    timestamp: data.timestamp || new Date().toISOString(),
    source: data.source || 'Unknown'
  };
  
  console.log(`[${logData.type.toUpperCase()}] Broadcasting: ${logData.message}`);
  io.emit('new-log', logData);
  return logData;
};

// Phase 3: Express API Endpoint for logs
app.post('/log', (req, res) => {
  const logData = broadcastLog(req.body);
  res.status(202).json({ status: 'Log received', data: logData });
});

io.on('connection', (socket) => {
  console.log(`New client connected: ${socket.id}`);

  // Emit a "welcome" log
  socket.emit('new-log', {
    type: 'success',
    message: `Connected to DevLog server as ${socket.id}`,
    timestamp: new Date().toISOString(),
    source: 'DevLog Server'
  });

  // Listen for incoming 'log' events from any client/app via Socket
  socket.on('log', (data) => {
    broadcastLog(data);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// Robust error handling for the server
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Please kill the process and try again.`);
    process.exit(1);
  } else {
    console.error('Server error:', e);
  }
});

server.listen(PORT, () => {
  console.log(`DevLog Server running on http://localhost:${PORT}`);
});
