# 🎵 Collaborative Playlist Builder

A real-time collaborative music playlist builder where multiple users can add songs, vote on them, and see updates instantly. Built with React, Node.js, Socket.io, and Spotify API.

## Features

- 🎶 **Real-time Collaboration** - See changes instantly as others add or vote on songs
- 🔍 **Spotify Search** - Search and add songs from Spotify's vast library
- 👍 **Voting System** - Upvote or downvote songs to reorder the playlist
- 👥 **Multi-user Support** - Multiple people can join and contribute to the same playlist
- 📱 **Responsive Design** - Works beautifully on desktop and mobile
- 🎨 **Modern UI** - Beautiful gradient design with smooth animations

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Spotify Developer Account (optional, for full functionality)

## Setup

### 1. Install Dependencies

From the root directory, run:

```bash
npm run install-all
```

This will install dependencies for the root, backend, and frontend.

### 2. Spotify API Setup (Optional but Recommended)

1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Create a new app
3. Copy your Client ID and Client Secret
4. In the `backend` folder, create a `.env` file:

```bash
cd backend
cp .env.example .env
```

5. Edit `.env` and add your credentials:

```
PORT=5001
CLIENT_URL=http://localhost:3000
SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here
```

**Note:** If you don't set up Spotify credentials, the app will work with mock data for demonstration purposes.

### 3. Run the Application

From the root directory:

```bash
npm run dev
```

This will start both the backend server (port 5001) and frontend (port 3000).

Or run them separately:

```bash
# Terminal 1 - Backend
npm run server

# Terminal 2 - Frontend
npm run client
```

## How to Use

1. **Create a Playlist**
   - Click "Create Playlist"
   - Enter your name and playlist name
   - Share the playlist ID with friends

2. **Join a Playlist**
   - Click "Join Playlist"
   - Enter your name and the playlist ID
   - Start adding songs!

3. **Add Songs**
   - Search for songs in the search bar
   - Click "Add" on any song you want

4. **Vote on Songs**
   - Use ▲ to upvote (move song up)
   - Use ▼ to downvote (move song down)
   - Songs are automatically sorted by votes

5. **Remove Songs**
   - Click the × button to remove a song

## Project Structure

```
collaborative-playlist-builder/
├── backend/
│   ├── server.js          # Express server with Socket.io
│   ├── package.json
│   └── .env.example       # Environment variables template
├── frontend/
│   ├── src/
│   │   ├── App.js         # Main React component
│   │   ├── App.css        # Styles
│   │   ├── index.js       # React entry point
│   │   └── index.css      # Global styles
│   ├── public/
│   └── package.json
├── package.json           # Root package.json with scripts
└── README.md
```

## Technologies Used

- **Frontend:** React, Socket.io-client, Axios
- **Backend:** Node.js, Express, Socket.io, Axios
- **API:** Spotify Web API
- **Real-time:** WebSockets (Socket.io)

## Future Enhancements

- [ ] User authentication
- [ ] Persistent storage (database)
- [ ] Playlist history
- [ ] Playback preview
- [ ] Export playlist to Spotify
- [ ] Chat feature
- [ ] Playlist themes/customization

## License

MIT

## Contributing

Feel free to fork, modify, and use this project for your own purposes!

