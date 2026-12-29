const { University, Course } = require('../model');
const ApiError = require('../utils/ApiError');
const { isValidObjectId } = require('mongoose');

const populateCourses = { path: 'courses', select: 'title isActive isPublished fees duration' };

function parseBoolean(value, fallback = false) {
    if (value === undefined || value === null || value === '') return fallback;
    if (typeof value === 'boolean') return value;
    const normalized = String(value).trim().toLowerCase();
    if (['true', '1', 'yes'].includes(normalized)) return true;
    if (['false', '0', 'no'].includes(normalized)) return false;
    return fallback;
}

function parseCourseIds(raw) {
    let items = raw;
    if (typeof raw === 'string') {
        const trimmed = raw.trim();
        if (!trimmed) return [];
        try {
            items = JSON.parse(trimmed);
        } catch {
            items = trimmed.split(',').map((id) => id.trim()).filter(Boolean);
        }
    }
    if (!Array.isArray(items)) return [];
    return [...new Set(items.map((id) => String(id || '').trim()).filter(Boolean))];
}

async function assertCourses(courseIds) {
    if (!courseIds.length) return [];
    for (const id of courseIds) {
        if (!isValidObjectId(id)) {
            throw new ApiError(400, 'Invalid course ID');
        }
    }
    const courses = await Course.find({ _id: { $in: courseIds } }).select('_id');
    if (courses.length !== courseIds.length) {
        throw new ApiError(400, 'One or more courses were not found');
    }
    return courseIds;
}

const createUniversity = async (payload) => {
    const courseIds = await assertCourses(parseCourseIds(payload.courses));
    const university = await University.create({
        logo: String(payload.logo || '').trim(),
        name: String(payload.name || '').trim(),
        type: payload.type,
        isActive: parseBoolean(payload.isActive, true),
        courses: courseIds,
        address: String(payload.address || '').trim(),
        educationType: payload.educationType,
        isFeatured: parseBoolean(payload.isFeatured, false),
    });
    if (!university) {
        throw new ApiError(400, 'Failed to create university');
    }
    return University.findById(university._id).populate(populateCourses);
};

const getAllUniversities = async (filter = {}, options = {}) => {
    const page = Math.max(1, Number(options.page) || 1);
    const limit = Math.max(1, Number(options.limit) || 50);
    const skip = (page - 1) * limit;
    const query = {};

    if (filter.type && ['private', 'state', 'centre'].includes(filter.type)) {
        query.type = filter.type;
    }
    if (filter.educationType && ['regular', 'distance', 'both'].includes(filter.educationType)) {
        query.educationType = filter.educationType;
    }
    if (filter.isActive === 'true' || filter.isActive === true) query.isActive = true;
    if (filter.isActive === 'false' || filter.isActive === false) query.isActive = false;
    if (filter.isFeatured === 'true' || filter.isFeatured === true) query.isFeatured = true;
    if (filter.isFeatured === 'false' || filter.isFeatured === false) query.isFeatured = false;
    if (filter.course) {
        if (!isValidObjectId(filter.course)) {
            throw new ApiError(400, 'Invalid course ID');
        }
        query.courses = filter.course;
    }
    if (filter.search) {
        const regex = { $regex: filter.search, $options: 'i' };
        query.$or = [{ name: regex }, { address: regex }];
    }

    const [universities, total, all, active, featured] = await Promise.all([
        University.find(query).populate(populateCourses).skip(skip).limit(limit).sort({ createdAt: -1 }),
        University.countDocuments(query),
        University.countDocuments({}),
        University.countDocuments({ isActive: true }),
        University.countDocuments({ isFeatured: true }),
    ]);
    const totalPages = Math.ceil(total / limit) || 1;

    return {
        universities,
        pagination: {
            total,
            page,
            limit,
            totalPages,
            hasNextPage: page < totalPages,
            hasPreviousPage: page > 1,
        },
        counts: {
            all,
            active,
            featured,
        },
    };
};

const getUniversityById = async (id) => {
    if (!isValidObjectId(id)) {
        throw new ApiError(400, 'Invalid university ID');
    }
    const university = await University.findById(id).populate(populateCourses);
    if (!university) {
        throw new ApiError(404, 'University not found');
    }
    return university;
};

const updateUniversity = async (id, payload) => {
    if (!isValidObjectId(id)) {
        throw new ApiError(400, 'Invalid university ID');
    }
    const existing = await University.findById(id);
    if (!existing) {
        throw new ApiError(404, 'University not found');
    }

    const courseIds = await assertCourses(parseCourseIds(payload.courses));
    existing.name = String(payload.name || '').trim();
    existing.type = payload.type;
    existing.isActive = parseBoolean(payload.isActive, existing.isActive);
    existing.courses = courseIds;
    existing.address = String(payload.address || '').trim();
    existing.educationType = payload.educationType;
    existing.isFeatured = parseBoolean(payload.isFeatured, existing.isFeatured);
    if (payload.logo !== undefined) {
        existing.logo = String(payload.logo || '').trim();
    }
    await existing.save();
    return University.findById(existing._id).populate(populateCourses);
};

const deleteUniversity = async (id) => {
    if (!isValidObjectId(id)) {
        throw new ApiError(400, 'Invalid university ID');
    }
    const university = await University.findByIdAndDelete(id);
    if (!university) {
        throw new ApiError(404, 'University not found');
    }
    return university;
};

const toggleUniversityStatus = async (id) => {
    const university = await getUniversityById(id);
    university.isActive = !university.isActive;
    await university.save();
    return University.findById(university._id).populate(populateCourses);
};

const toggleUniversityFeatured = async (id) => {
    const university = await getUniversityById(id);
    university.isFeatured = !university.isFeatured;
    await university.save();
    return University.findById(university._id).populate(populateCourses);
};

module.exports = {
    createUniversity,
    getAllUniversities,
    getUniversityById,
    updateUniversity,
    deleteUniversity,
    toggleUniversityStatus,
    toggleUniversityFeatured,
};
