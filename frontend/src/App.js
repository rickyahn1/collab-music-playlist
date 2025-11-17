import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import './App.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

function App() {
  const [screen, setScreen] = useState('home'); // 'home', 'create', 'join', 'playlist'
  const [playlistId, setPlaylistId] = useState('');
  const [playlist, setPlaylist] = useState(null);
  const [userName, setUserName] = useState('');
  const [playlistName, setPlaylistName] = useState('');
  const [socket, setSocket] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [connectedUsers, setConnectedUsers] = useState([]);

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io(API_URL);
    setSocket(newSocket);

    newSocket.on('playlist-updated', (updatedPlaylist) => {
      setPlaylist(updatedPlaylist);
    });

    newSocket.on('user-joined', ({ userName }) => {
      setConnectedUsers(prev => [...prev, userName]);
    });

    newSocket.on('user-left', ({ userName }) => {
      setConnectedUsers(prev => prev.filter(u => u !== userName));
    });

    return () => {
      newSocket.close();
    };
  }, []);

  const handleCreatePlaylist = async () => {
    if (!playlistName.trim() || !userName.trim()) {
      alert('Please enter both playlist name and your name');
      return;
    }

    try {
      const response = await axios.post(`${API_URL}/api/playlists`, {
        name: playlistName,
        hostName: userName
      });

      setPlaylist(response.data);
      setPlaylistId(response.data.id);
      socket.emit('join-playlist', { playlistId: response.data.id, userName });
      setScreen('playlist');
    } catch (error) {
      console.error('Error creating playlist:', error);
      alert('Failed to create playlist');
    }
  };

  const handleJoinPlaylist = async () => {
    if (!playlistId.trim() || !userName.trim()) {
      alert('Please enter both playlist ID and your name');
      return;
    }

    try {
      const response = await axios.get(`${API_URL}/api/playlists/${playlistId}`);
      setPlaylist(response.data);
      socket.emit('join-playlist', { playlistId, userName });
      setScreen('playlist');
    } catch (error) {
      alert('Playlist not found. Please check the ID.');
    }
  };

  const handleSearch = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await axios.post(`${API_URL}/api/search`, { query });
      setSearchResults(response.data.tracks?.items || []);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddSong = (song) => {
    socket.emit('add-song', { playlistId, song });
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleVote = (songId, voteType) => {
    socket.emit('vote-song', { playlistId, songId, voteType });
  };

  const handleRemoveSong = (songId) => {
    socket.emit('remove-song', { playlistId, songId });
  };

  const getVoteStatus = (song) => {
    if (!socket) return null;
    const userVote = song.voters?.find(v => v.socketId === socket.id);
    return userVote ? userVote.vote : null;
  };

  if (screen === 'home') {
    return (
      <div className="app">
        <div className="container">
          <h1 className="title">🎵 Collaborative Playlist Builder</h1>
          <p className="subtitle">Create or join a playlist and build it together in real-time!</p>
          
          <div className="button-group">
            <button className="btn btn-primary" onClick={() => setScreen('create')}>
              Create Playlist
            </button>
            <button className="btn btn-secondary" onClick={() => setScreen('join')}>
              Join Playlist
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'create') {
    return (
      <div className="app">
        <div className="container">
          <button className="back-btn" onClick={() => setScreen('home')}>← Back</button>
          <h2>Create New Playlist</h2>
          <div className="form-group">
            <input
              type="text"
              placeholder="Your Name"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="input"
            />
            <input
              type="text"
              placeholder="Playlist Name"
              value={playlistName}
              onChange={(e) => setPlaylistName(e.target.value)}
              className="input"
            />
            <button className="btn btn-primary" onClick={handleCreatePlaylist}>
              Create
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'join') {
    return (
      <div className="app">
        <div className="container">
          <button className="back-btn" onClick={() => setScreen('home')}>← Back</button>
          <h2>Join Playlist</h2>
          <div className="form-group">
            <input
              type="text"
              placeholder="Your Name"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="input"
            />
            <input
              type="text"
              placeholder="Playlist ID"
              value={playlistId}
              onChange={(e) => setPlaylistId(e.target.value)}
              className="input"
            />
            <button className="btn btn-primary" onClick={handleJoinPlaylist}>
              Join
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'playlist' && playlist) {
    return (
      <div className="app">
        <div className="playlist-container">
          <div className="playlist-header">
            <div>
              <h1>{playlist.name}</h1>
              <p className="playlist-id">ID: {playlist.id}</p>
              <p className="connected-users">👥 {connectedUsers.length + 1} connected</p>
            </div>
            <button className="btn btn-secondary" onClick={() => {
              navigator.clipboard.writeText(playlist.id);
              alert('Playlist ID copied to clipboard!');
            }}>
              Copy ID
            </button>
          </div>

          <div className="search-section">
            <div className="search-box">
              <input
                type="text"
                placeholder="Search for songs..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  handleSearch(e.target.value);
                }}
                className="search-input"
              />
              {isSearching && <div className="spinner"></div>}
            </div>

            {searchResults.length > 0 && (
              <div className="search-results">
                {searchResults.map((song) => (
                  <div key={song.id} className="search-result-item">
                    <img
                      src={song.album?.images?.[2]?.url || song.album?.images?.[0]?.url || 'https://via.placeholder.com/64'}
                      alt={song.album?.name}
                      className="song-thumbnail"
                    />
                    <div className="song-info">
                      <div className="song-name">{song.name}</div>
                      <div className="song-artist">{song.artists?.map(a => a.name).join(', ')}</div>
                    </div>
                    <button
                      className="btn btn-small"
                      onClick={() => handleAddSong(song)}
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="playlist-songs">
            <h2>Songs ({playlist.songs.length})</h2>
            {playlist.songs.length === 0 ? (
              <div className="empty-state">
                <p>No songs yet. Search and add some songs!</p>
              </div>
            ) : (
              <div className="songs-list">
                {playlist.songs.map((song, index) => {
                  const voteStatus = getVoteStatus(song);
                  return (
                    <div key={song.id} className="song-item">
                      <div className="song-rank">#{index + 1}</div>
                      <img
                        src={song.album?.images?.[2]?.url || song.album?.images?.[0]?.url || 'https://via.placeholder.com/64'}
                        alt={song.album?.name}
                        className="song-thumbnail"
                      />
                      <div className="song-info">
                        <div className="song-name">{song.name}</div>
                        <div className="song-artist">{song.artists?.map(a => a.name).join(', ')}</div>
                        <div className="song-meta">Added by {song.addedBy}</div>
                      </div>
                      <div className="vote-section">
                        <div className="vote-count">{song.votes > 0 ? '+' : ''}{song.votes}</div>
                        <div className="vote-buttons">
                          <button
                            className={`vote-btn ${voteStatus === 'up' ? 'active' : ''}`}
                            onClick={() => handleVote(song.id, voteStatus === 'up' ? 'remove' : 'up')}
                          >
                            ▲
                          </button>
                          <button
                            className={`vote-btn ${voteStatus === 'down' ? 'active' : ''}`}
                            onClick={() => handleVote(song.id, voteStatus === 'down' ? 'remove' : 'down')}
                          >
                            ▼
                          </button>
                        </div>
                        <button
                          className="remove-btn"
                          onClick={() => handleRemoveSong(song.id)}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default App;

