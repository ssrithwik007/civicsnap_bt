const fs = require('fs');
const path = require('path');
const multer = require('multer');
const Complaint = require('../models/Complaint');
const Review = require('../models/Review');
const { handleControllerError, sendError } = require('../utils/httpErrors');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'application/pdf']);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.pdf']);

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const COMPLAINT_POPULATE = [
  { path: 'citizenId', select: 'name email phone role isFlagged' },
  { path: 'department', select: 'name' },
  { path: 'officerId', select: 'name email role isFlagged' },
];

function normalizeUploadPath(filePath) {
  return path.relative(path.join(__dirname, '..'), filePath).replace(/\\/g, '/');
}

function isSupportedUpload(file) {
  const extension = path.extname(file.originalname || '').toLowerCase();
  return ALLOWED_MIME_TYPES.has(file.mimetype) || ALLOWED_EXTENSIONS.has(extension);
}

function buildAttachmentRecord(file) {
  return {
    fileUrl: normalizeUploadPath(file.path),
    fileType: file.mimetype === 'application/pdf' ? 'pdf' : 'image',
  };
}

function resolveComplaintPriority(priority) {
  if (priority === 'High' || priority === 'Low' || priority === 'Medium') {
    return priority;
  }

  if (priority === 'Normal') {
    return 'Medium';
  }

  return undefined;
}

function parseCoordinate(value) {
  if (value === undefined || value === null || value === '') {
    return { hasValue: false, numericValue: null };
  }

  const numericValue = Number(value);
  return {
    hasValue: true,
    numericValue,
  };
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname || '').toLowerCase();
    const safeBaseName = path
      .basename(file.originalname || 'attachment', extension)
      .replace(/[^a-z0-9-_]+/gi, '-')
      .slice(0, 40) || 'attachment';

    cb(null, `${Date.now()}-${safeBaseName}${extension}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (!isSupportedUpload(file)) {
      cb(new Error('Only JPG, JPEG, PNG, and PDF files are supported.'));
      return;
    }

    cb(null, true);
  },
});

const complaintUpload = upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'attachments', maxCount: 6 },
]);

function extractComplaintFiles(req) {
  const singleImageFile = req.files?.image?.[0] || req.file || null;
  const attachmentFiles = Array.isArray(req.files?.attachments) ? req.files.attachments : [];
  const allFiles = [
    ...(singleImageFile ? [singleImageFile] : []),
    ...attachmentFiles,
  ];

  return {
    singleImageFile,
    attachments: allFiles.map(buildAttachmentRecord),
  };
}

function complaintQuery(baseQuery) {
  return baseQuery.populate(COMPLAINT_POPULATE).sort({ createdAt: -1 });
}

const createComplaint = async (req, res) => {
  const {
    citizenType,
    description,
    category,
    department,
    latitude,
    longitude,
    mapsLink,
    priority,
  } = req.body;

  const { singleImageFile, attachments } = extractComplaintFiles(req);
  const imageUrl =
    (singleImageFile && normalizeUploadPath(singleImageFile.path)) ||
    attachments.find((attachment) => attachment.fileType === 'image')?.fileUrl ||
    null;
  const parsedLatitude = parseCoordinate(latitude);
  const parsedLongitude = parseCoordinate(longitude);

  try {
    if (!category) {
      return sendError(res, 400, 'Please choose a complaint category.');
    }

    if (!department) {
      return sendError(res, 400, 'Please choose a department for this complaint.');
    }

    if (parsedLatitude.hasValue !== parsedLongitude.hasValue) {
      return sendError(res, 400, 'Please provide both latitude and longitude for the complaint location.');
    }

    if (
      (parsedLatitude.hasValue && Number.isNaN(parsedLatitude.numericValue)) ||
      (parsedLongitude.hasValue && Number.isNaN(parsedLongitude.numericValue))
    ) {
      return sendError(res, 400, 'Please provide a valid complaint location.');
    }

    const complaint = new Complaint({
      citizenType: req.user?.role === 'citizen' ? 'registered' : citizenType || 'guest',
      citizenId: req.user?.role === 'citizen' ? req.user.id : null,
      imageUrl,
      attachments,
      description: String(description || '').trim(),
      category,
      department,
      latitude: parsedLatitude.hasValue ? parsedLatitude.numericValue : undefined,
      longitude: parsedLongitude.hasValue ? parsedLongitude.numericValue : undefined,
      mapsLink: String(mapsLink || '').trim(),
      priority: resolveComplaintPriority(priority),
    });

    await complaint.save();
    const savedComplaint = await complaintQuery(Complaint.findById(complaint._id));
    res.status(201).json(savedComplaint);
  } catch (err) {
    handleControllerError(res, err, 'Unable to submit the complaint right now. Please try again.');
  }
};

const getMyComplaints = async (req, res) => {
  try {
    const complaints = await complaintQuery(Complaint.find({ citizenId: req.user.id }));
    res.json(complaints);
  } catch (err) {
    handleControllerError(res, err, 'Unable to load your complaints right now. Please try again.');
  }
};

const getComplaintById = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id).populate(COMPLAINT_POPULATE);
    if (!complaint) {
      return sendError(res, 404, 'Complaint not found.');
    }

    if (req.user?.role === 'citizen' && complaint.citizenId?._id?.toString() !== req.user.id) {
      return sendError(res, 403, 'You can only view your own complaints.');
    }

    res.json(complaint);
  } catch (err) {
    handleControllerError(res, err, 'Unable to load that complaint right now. Please try again.');
  }
};

const submitReview = async (req, res) => {
  const { rating, feedback } = req.body;
  const imageUrl = req.file ? normalizeUploadPath(req.file.path) : null;
  const numericRating = Number(rating);

  try {
    if (!req.params.id) {
      return sendError(res, 400, 'Complaint ID is required to submit a review.');
    }

    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return sendError(res, 400, 'Please choose a rating between 1 and 5.');
    }

    const complaint = await Complaint.findById(req.params.id).select('_id');
    if (!complaint) {
      return sendError(res, 404, 'Complaint not found.');
    }

    const review = new Review({
      complaintId: req.params.id,
      rating: numericRating,
      feedback: String(feedback || '').trim(),
      imageUrl,
      createdBy: req.user.id,
    });
    await review.save();
    res.status(201).json({ review });
  } catch (err) {
    handleControllerError(res, err, 'Unable to submit your review right now. Please try again.');
  }
};

module.exports = {
  complaintUpload,
  createComplaint,
  getMyComplaints,
  getComplaintById,
  submitReview,
  upload,
  COMPLAINT_POPULATE,
};
