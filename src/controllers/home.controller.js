const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const { homeService } = require('../services');
const {
    uploadToCloudinary,
    deleteFromCloudinary,
    deleteLocalFile,
    resolveMulterPath,
} = require('../utils/cloudinary');

function toHome(home) {
    const data = typeof home.toObject === 'function' ? home.toObject() : home;
    return {
        id: String(data._id || data.id || ''),
        logo: data.logo || '',
        heroImage: data.heroImage || '',
        badgeText: data.badgeText || '',
        heading: data.heading || '',
        headingHighlight: data.headingHighlight || '',
        description: data.description || '',
        recognition: data.recognition || '',
        rating: data.rating || '',
        scholarship: data.scholarship || '',
        stats: (data.stats || []).map((stat) => ({
            id: String(stat._id || stat.id || ''),
            value: stat.value || '',
            label: stat.label || '',
        })),
        createdAt: data.createdAt || null,
        updatedAt: data.updatedAt || null,
    };
}

const getHome = asyncHandler(async (_req, res) => {
    const home = await homeService.getHome();
    res.status(200).json(new ApiResponse(200, { home: toHome(home) }, 'Home content fetched successfully'));
});

const updateHome = asyncHandler(async (req, res) => {
    const existing = await homeService.getHome();
    const payload = { ...req.body };
    const localPaths = [];
    const uploadedUrls = [];

    try {
        if (req.files?.logo?.[0]) {
            const localPath = resolveMulterPath(req.files.logo[0]);
            localPaths.push(localPath);
            const uploaded = await uploadToCloudinary(localPath, 'coding-hubs/home');
            payload.logo = uploaded.url;
            uploadedUrls.push(uploaded.url);
        }
        if (req.files?.heroImage?.[0]) {
            const localPath = resolveMulterPath(req.files.heroImage[0]);
            localPaths.push(localPath);
            const uploaded = await uploadToCloudinary(localPath, 'coding-hubs/home');
            payload.heroImage = uploaded.url;
            uploadedUrls.push(uploaded.url);
        }

        const home = await homeService.updateHome(payload);
        if (payload.logo && existing.logo && existing.logo !== payload.logo) {
            await deleteFromCloudinary(existing.logo);
        }
        if (payload.heroImage && existing.heroImage && existing.heroImage !== payload.heroImage) {
            await deleteFromCloudinary(existing.heroImage);
        }
        res.status(200).json(new ApiResponse(200, { home: toHome(home) }, 'Home content updated successfully'));
    } catch (error) {
        localPaths.forEach(deleteLocalFile);
        await Promise.all(uploadedUrls.map((url) => deleteFromCloudinary(url)));
        throw error;
    }
});

module.exports = {
    getHome,
    updateHome,
};
