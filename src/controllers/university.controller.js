const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const { universityService } = require('../services');
const {
    uploadToCloudinary,
    deleteFromCloudinary,
    deleteLocalFile,
    resolveMulterPath,
} = require('../utils/cloudinary');

function toCourse(course) {
    if (!course) return null;
    if (typeof course !== 'object') {
        return { id: String(course), title: '' };
    }
    return {
        id: String(course._id || course.id || ''),
        title: course.title || '',
        isActive: course.isActive !== false,
    };
}

function toUniversity(university) {
    const data = typeof university.toObject === 'function' ? university.toObject() : university;
    return {
        id: String(data._id || data.id || ''),
        logo: data.logo || '',
        name: data.name || '',
        type: data.type || '',
        isActive: data.isActive !== false,
        courses: Array.isArray(data.courses) ? data.courses.map(toCourse).filter(Boolean) : [],
        address: data.address || '',
        educationType: data.educationType || '',
        isFeatured: Boolean(data.isFeatured),
        createdAt: data.createdAt || null,
        updatedAt: data.updatedAt || null,
    };
}

const createUniversity = asyncHandler(async (req, res) => {
    const payload = { ...req.body };
    const localPath = resolveMulterPath(req.file);
    let logoUrl = '';

    try {
        if (req.file) {
            const uploaded = await uploadToCloudinary(localPath, 'coding-hubs/universities');
            logoUrl = uploaded.url;
            payload.logo = logoUrl;
        }
        const university = await universityService.createUniversity(payload);
        res.status(201).json(
            new ApiResponse(201, { university: toUniversity(university) }, 'University created successfully'),
        );
    } catch (error) {
        deleteLocalFile(localPath);
        if (logoUrl) await deleteFromCloudinary(logoUrl);
        throw error;
    }
});

const getAllUniversities = asyncHandler(async (req, res) => {
    const { search, page, limit, type, educationType, isActive, isFeatured, course } = req.query;
    const { universities, pagination, counts } = await universityService.getAllUniversities(
        { search, type, educationType, isActive, isFeatured, course },
        { page: Number(page) || 1, limit: Number(limit) || 50 },
    );
    res.status(200).json(
        new ApiResponse(
            200,
            { universities: universities.map(toUniversity), pagination, counts },
            'Universities fetched successfully',
        ),
    );
});

const getUniversityById = asyncHandler(async (req, res) => {
    const university = await universityService.getUniversityById(req.params.id);
    res.status(200).json(
        new ApiResponse(200, { university: toUniversity(university) }, 'University fetched successfully'),
    );
});

const updateUniversity = asyncHandler(async (req, res) => {
    const existing = await universityService.getUniversityById(req.params.id);
    const payload = { ...req.body };
    const localPath = resolveMulterPath(req.file);
    let logoUrl = '';

    try {
        if (req.file) {
            const uploaded = await uploadToCloudinary(localPath, 'coding-hubs/universities');
            logoUrl = uploaded.url;
            payload.logo = logoUrl;
        }
        const university = await universityService.updateUniversity(req.params.id, payload);
        if (logoUrl && existing.logo && existing.logo !== logoUrl) {
            await deleteFromCloudinary(existing.logo);
        }
        res.status(200).json(
            new ApiResponse(200, { university: toUniversity(university) }, 'University updated successfully'),
        );
    } catch (error) {
        deleteLocalFile(localPath);
        if (logoUrl) await deleteFromCloudinary(logoUrl);
        throw error;
    }
});

const deleteUniversity = asyncHandler(async (req, res) => {
    const university = await universityService.deleteUniversity(req.params.id);
    if (university.logo) await deleteFromCloudinary(university.logo);
    res.status(200).json(new ApiResponse(200, null, 'University deleted successfully'));
});

const toggleUniversityStatus = asyncHandler(async (req, res) => {
    const university = await universityService.toggleUniversityStatus(req.params.id);
    res.status(200).json(
        new ApiResponse(200, { university: toUniversity(university) }, 'University status toggled successfully'),
    );
});

const toggleUniversityFeatured = asyncHandler(async (req, res) => {
    const university = await universityService.toggleUniversityFeatured(req.params.id);
    res.status(200).json(
        new ApiResponse(200, { university: toUniversity(university) }, 'University featured toggled successfully'),
    );
});

module.exports = {
    createUniversity,
    getAllUniversities,
    getUniversityById,
    updateUniversity,
    deleteUniversity,
    toggleUniversityStatus,
    toggleUniversityFeatured,
};
