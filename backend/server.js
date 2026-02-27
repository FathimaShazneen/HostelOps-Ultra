const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const User = require('./models/User');
const Complaint = require('./models/Complaint');
const { protect, admin } = require('./middleware/auth');

const app = express();

// Middleware
app.use(cors({
    origin: ['http://localhost:8080', 'http://127.0.0.1:8080'],
    credentials: true
}));
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('✅ MongoDB Connected'))
    .catch(err => console.log('❌ MongoDB Error:', err));

// ============= AUTH ROUTES =============

// Register
app.post('/api/users/register', async (req, res) => {
    try {
        const { name, email, password, room, role } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            room,
            role: role || 'student'
        });

        const token = jwt.sign(
            { id: user._id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE }
        );

        res.json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                room: user.room
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Login
app.post('/api/users/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: user._id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE }
        );

        res.json({
            success: true,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                room: user.room
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get current user
app.get('/api/users/me', protect, async (req, res) => {
    res.json({ success: true, user: req.user });
});

// ============= COMPLAINT ROUTES =============

// Get complaints
app.get('/api/complaints', protect, async (req, res) => {
    try {
        let query = {};
        if (req.user.role === 'student') {
            query.userId = req.user._id;
        }

        const complaints = await Complaint.find(query)
            .populate('userId', 'name email room')
            .sort({ createdAt: -1 });

        res.json({ success: true, complaints });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Create complaint
app.post('/api/complaints', protect, async (req, res) => {
    try {
        const { category, description, priority } = req.body;

        const categoryDisplay = {
            'plumbing': '🚰 Plumbing',
            'electrical': '⚡ Electrical',
            'furniture': '🪑 Furniture',
            'cleaning': '🧹 Cleaning',
            'internet': '🌐 Internet',
            'other': '📌 Other'
        }[category] || category;

        const complaint = await Complaint.create({
            userId: req.user._id,
            userName: req.user.name,
            category,
            categoryDisplay,
            description,
            priority,
            room: req.user.room,
            status: 'pending',
            time: new Date().toLocaleString()
        });

        res.status(201).json({ success: true, complaint });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Update complaint status
app.patch('/api/complaints/:id', protect, admin, async (req, res) => {
    try {
        const { status } = req.body;
        const complaint = await Complaint.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );
        res.json({ success: true, complaint });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Delete complaint
app.delete('/api/complaints/:id', protect, admin, async (req, res) => {
    try {
        await Complaint.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
});