const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
  citizenType: {
    type: String,
    enum: ['guest', 'registered'],
    required: true,
  },
  citizenId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  imageUrl: {
    type: String,
  },
  attachments: [
    {
      fileUrl: {
        type: String,
      },
      fileType: {
        type: String,
      },
    },
  ],
  description: {
    type: String,
  },
  category: {
    type: String,
    required: true,
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: true,
  },
  latitude: {
    type: Number,
  },
  longitude: {
    type: Number,
  },
  mapsLink: {
    type: String,
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Resolved', 'Rejected'],
    default: 'Pending',
  },
  rejectionReason: {
    type: String,
  },
  resolutionProofImage: {
    type: String,
  },
  officerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Complaint', complaintSchema);
