const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const { aboutService } = require('../services');
const {
    uploadToCloudinary,
    deleteFromCloudinary,
    deleteLocalFile,
    resolveMulterPath,
} = require('../utils/cloudinary');

function toAbout(about) {
    const data = typeof about.toObject === 'function' ? about.toObject() : about;
    return {
        id: String(data._id || data.id || ''),
        heroEyebrow: data.heroEyebrow || '',
        heroTitle: data.heroTitle || '',
        heroDescription: data.heroDescription || '',
        storyImage: data.storyImage || '',
        storyEyebrow: data.storyEyebrow || '',
        storyTitle: data.storyTitle || '',
        storyBody: data.storyBody || '',
        missionTitle: data.missionTitle || '',
        missionText: data.missionText || '',
        valuesTitle: data.valuesTitle || '',
        valuesText: data.valuesText || '',
        createdAt: data.createdAt || null,
        updatedAt: data.updatedAt || null,
    };
}

const getAbout = asyncHandler(async (_req, res) => {
    const about = await aboutService.getAbout();
    res.status(200).json(new ApiResponse(200, { about: toAbout(about) }, 'About content fetched successfully'));
});

const updateAbout = asyncHandler(async (req, res) => {
    const existing = await aboutService.getAbout();
    const payload = { ...req.body };
    const localPath = resolveMulterPath(req.file);
    let imageUrl = '';

    try {
        if (req.file) {
            const uploaded = await uploadToCloudinary(localPath, 'coding-hubs/about');
            imageUrl = uploaded.url;
            payload.storyImage = imageUrl;
        }

        const about = await aboutService.updateAbout(payload);
        if (payload.storyImage && existing.storyImage && existing.storyImage !== payload.storyImage) {
            await deleteFromCloudinary(existing.storyImage);
        }
        res.status(200).json(new ApiResponse(200, { about: toAbout(about) }, 'About content updated successfully'));
    } catch (error) {
        deleteLocalFile(localPath);
        if (imageUrl) await deleteFromCloudinary(imageUrl);
        throw error;
    }
});

module.exports = {
    getAbout,
    updateAbout,
};
