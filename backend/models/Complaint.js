const mongoose = require('mongoose');

const ComplaintSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    userName: {
        type: String,
        required: true
    },
    category: {
        type: String,
        enum: ['plumbing', 'electrical', 'furniture', 'cleaning', 'internet', 'other'],
        required: true
    },
    categoryDisplay: {
        type: String
    },
    description: {
        type: String,
        required: [true, 'Please provide description']
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    },
    room: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'progress', 'resolved'],
        default: 'pending'
    },
    time: {
        type: String
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Complaint', ComplaintSchema);