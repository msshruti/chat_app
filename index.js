const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const db = require('./db');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Adjust this for production
        methods: ["GET", "POST"]
    }
});

const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

let onlineUsers = {};

// Socket.IO Logic
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Handle user joining (associating socket with username)
    socket.on('join', (username) => {
        onlineUsers[socket.id] = username;
        io.emit('update_user_list', Object.values(onlineUsers));
        console.log(`${username} joined. Online users:`, Object.values(onlineUsers));
    });

    // Handle real-time broadcast of messages
    socket.on('send_message', (data) => {
        if (data.receiver_username) {
            // Find the socket ID of the receiver
            const receiverSocketId = Object.keys(onlineUsers).find(
                id => onlineUsers[id] === data.receiver_username
            );
            
            if (receiverSocketId) {
                // Send only to the receiver
                io.to(receiverSocketId).emit('receive_message', data);
            }
        } else {
            // Broadcast the message to all OTHER connected clients (fallback)
            socket.broadcast.emit('receive_message', data);
        }
    });

    socket.on('disconnect', () => {
        const username = onlineUsers[socket.id];
        if (username) {
            delete onlineUsers[socket.id];
            io.emit('update_user_list', Object.values(onlineUsers));
            console.log(`${username} disconnected.`);
        }
        console.log('Socket disconnected:', socket.id);
    });
});

// REST Routes (Kept for compatibility)

// 1. POST /register -> create user
app.post('/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await db.query(
            'INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id, username',
            [username, password]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Username already exists or server error' });
    }
});

// 2. POST /login -> login user
app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await db.query(
            'SELECT * FROM users WHERE username = $1 AND password = $2',
            [username, password]
        );
        if (result.rows.length > 0) {
            res.json({ message: 'Login successful', user: { id: result.rows[0].id, username: result.rows[0].username } });
        } else {
            res.status(401).json({ error: 'Invalid credentials' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// 3. GET /messages -> get messages for a conversation
app.get('/messages', async (req, res) => {
    const { user1, user2 } = req.query;
    try {
        let result;
        if (user1 && user2) {
            result = await db.query(
                `SELECT * FROM messages 
                 WHERE (username = $1 AND receiver_username = $2) 
                    OR (username = $2 AND receiver_username = $1) 
                 ORDER BY created_at ASC`,
                [user1, user2]
            );
        } else {
            // For backward compatibility: only global messages (where receiver is null)
            result = await db.query('SELECT * FROM messages WHERE receiver_username IS NULL ORDER BY created_at ASC');
        }
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// 4. POST /messages -> save and broadcast message
app.post('/messages', async (req, res) => {
    const { username, content, receiver_username } = req.body;
    try {
        const result = await db.query(
            'INSERT INTO messages (username, content, receiver_username) VALUES ($1, $2, $3) RETURNING *',
            [username, content, receiver_username || null]
        );
        const newMessage = result.rows[0];
        res.status(201).json(newMessage);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Start the server
server.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
