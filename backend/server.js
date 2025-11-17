import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// In-memory storage (in production, use a database)
const playlists = new Map();
const users = new Map();

// Spotify API configuration
const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;

// Get Spotify access token
async function getSpotifyToken() {
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) {
    console.warn('Spotify credentials not configured. Search will be limited.');
    return null;
  }

  try {
    const response = await axios.post(
      'https://accounts.spotify.com/api/token',
      'grant_type=client_credentials',
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64')}`
        }
      }
    );
    return response.data.access_token;
  } catch (error) {
    console.error('Error getting Spotify token:', error.message);
    return null;
  }
}

// Search Spotify
app.post('/api/search', async (req, res) => {
  const { query } = req.body;
  
  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }

  const token = await getSpotifyToken();
  
  if (!token) {
    // Return mock data if Spotify is not configured
    return res.json({
      tracks: {
        items: [
          {
            id: 'mock-1',
            name: 'Example Song 1',
            artists: [{ name: 'Example Artist' }],
            album: { name: 'Example Album', images: [{ url: 'https://via.placeholder.com/300' }] },
            preview_url: null,
            external_urls: { spotify: '#' }
          },
          {
            id: 'mock-2',
            name: 'Example Song 2',
            artists: [{ name: 'Another Artist' }],
            album: { name: 'Another Album', images: [{ url: 'https://via.placeholder.com/300' }] },
            preview_url: null,
            external_urls: { spotify: '#' }
          }
        ]
      }
    });
  }

  try {
    const response = await axios.get('https://api.spotify.com/v1/search', {
      params: {
        q: query,
        type: 'track',
        limit: 20
      },
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    res.json(response.data);
  } catch (error) {
    console.error('Spotify search error:', error.message);
    res.status(500).json({ error: 'Failed to search Spotify' });
  }
});

// Create a new playlist
app.post('/api/playlists', (req, res) => {
  const { name, hostName } = req.body;
  const playlistId = Math.random().toString(36).substring(2, 15);
  
  const playlist = {
    id: playlistId,
    name: name || 'Untitled Playlist',
    hostName: hostName || 'Anonymous',
    songs: [],
    createdAt: new Date().toISOString()
  };
  
  playlists.set(playlistId, playlist);
  res.json(playlist);
});

// Get playlist
app.get('/api/playlists/:id', (req, res) => {
  const playlist = playlists.get(req.params.id);
  if (!playlist) {
    return res.status(404).json({ error: 'Playlist not found' });
  }
  res.json(playlist);
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-playlist', ({ playlistId, userName }) => {
    socket.join(playlistId);
    users.set(socket.id, { playlistId, userName });
    
    const playlist = playlists.get(playlistId);
    if (playlist) {
      socket.emit('playlist-updated', playlist);
    }
    
    io.to(playlistId).emit('user-joined', { userName, socketId: socket.id });
  });

  socket.on('add-song', ({ playlistId, song }) => {
    const playlist = playlists.get(playlistId);
    if (!playlist) return;

    // Check if song already exists
    const exists = playlist.songs.some(s => s.id === song.id);
    if (exists) {
      socket.emit('error', { message: 'Song already in playlist' });
      return;
    }

    const songWithVotes = {
      ...song,
      votes: 0,
      voters: [],
      addedBy: users.get(socket.id)?.userName || 'Anonymous',
      addedAt: new Date().toISOString()
    };

    playlist.songs.push(songWithVotes);
    playlists.set(playlistId, playlist);
    
    io.to(playlistId).emit('playlist-updated', playlist);
  });

  socket.on('vote-song', ({ playlistId, songId, voteType }) => {
    const playlist = playlists.get(playlistId);
    if (!playlist) return;

    const song = playlist.songs.find(s => s.id === songId);
    if (!song) return;

    const user = users.get(socket.id);
    if (!user) return;

    // Remove existing vote from this user
    const existingVoteIndex = song.voters.findIndex(v => v.socketId === socket.id);
    if (existingVoteIndex !== -1) {
      const existingVote = song.voters[existingVoteIndex];
      song.votes -= existingVote.vote === 'up' ? 1 : -1;
      song.voters.splice(existingVoteIndex, 1);
    }

    // Add new vote
    if (voteType !== 'remove') {
      song.voters.push({ socketId: socket.id, userName: user.userName, vote: voteType });
      song.votes += voteType === 'up' ? 1 : -1;
    }

    // Sort songs by votes (highest first)
    playlist.songs.sort((a, b) => b.votes - a.votes);

    playlists.set(playlistId, playlist);
    io.to(playlistId).emit('playlist-updated', playlist);
  });

  socket.on('remove-song', ({ playlistId, songId }) => {
    const playlist = playlists.get(playlistId);
    if (!playlist) return;

    playlist.songs = playlist.songs.filter(s => s.id !== songId);
    playlists.set(playlistId, playlist);
    
    io.to(playlistId).emit('playlist-updated', playlist);
  });

  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (user) {
      io.to(user.playlistId).emit('user-left', { userName: user.userName });
      users.delete(socket.id);
    }
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5001;
httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Socket.io ready for connections`);
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) {
    console.log(`⚠️  Spotify API not configured - using mock data`);
    console.log(`   Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env for full functionality`);
  }
});

