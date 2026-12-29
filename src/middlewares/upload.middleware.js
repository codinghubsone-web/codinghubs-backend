const fs = require('fs');
const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

// Temp local storage — files are uploaded to Cloudinary then deleted.
const tempUploadDir = path.join(__dirname, '../../public/uploads/temp');
fs.mkdirSync(tempUploadDir, { recursive: true });

function handleMulterError(err, label, maxBytes, next) {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return next(new ApiError(400, `${label} must be ${Math.round(maxBytes / (1024 * 1024))}MB or smaller`));
        }
        return next(new ApiError(400, err.message));
    }
    next(err);
}

function createDiskStorage() {
    return multer.diskStorage({
        destination: (_req, _file, cb) => cb(null, tempUploadDir),
        filename: (_req, file, cb) => {
            const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
            cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
        },
    });
}

function createImageUpload({ field, maxBytes, label }) {
    const upload = multer({
        storage: createDiskStorage(),
        limits: { fileSize: maxBytes },
        fileFilter: (_req, file, cb) => {
            if (!file.mimetype || !file.mimetype.startsWith('image/')) {
                return cb(new ApiError(400, `${label} must be an image file`));
            }
            cb(null, true);
        },
    });

    return (req, res, next) => {
        upload.single(field)(req, res, (err) => handleMulterError(err, label, maxBytes, next));
    };
}

function createFieldsImageUpload({ fields, maxBytes, label }) {
    const upload = multer({
        storage: createDiskStorage(),
        limits: { fileSize: maxBytes },
        fileFilter: (_req, file, cb) => {
            if (!file.mimetype || !file.mimetype.startsWith('image/')) {
                return cb(new ApiError(400, `${label} must be an image file`));
            }
            cb(null, true);
        },
    });

    return (req, res, next) => {
        upload.fields(fields)(req, res, (err) => handleMulterError(err, label, maxBytes, next));
    };
}

const uploadAvatar = createImageUpload({
    field: 'avatar',
    maxBytes: 2 * 1024 * 1024,
    label: 'Avatar',
});

const uploadGalleryImage = createImageUpload({
    field: 'image',
    maxBytes: 5 * 1024 * 1024,
    label: 'Gallery image',
});

const uploadAboutImage = createImageUpload({
    field: 'storyImage',
    maxBytes: 5 * 1024 * 1024,
    label: 'About story image',
});

const uploadHomeImages = createFieldsImageUpload({
    fields: [
        { name: 'logo', maxCount: 1 },
        { name: 'heroImage', maxCount: 1 },
    ],
    maxBytes: 5 * 1024 * 1024,
    label: 'Home image',
});

const uploadUniversityLogo = createImageUpload({
    field: 'logo',
    maxBytes: 5 * 1024 * 1024,
    label: 'University logo',
});

module.exports = {
    uploadAvatar,
    uploadGalleryImage,
    uploadAboutImage,
    uploadHomeImages,
    uploadUniversityLogo,
    tempUploadDir,
};
