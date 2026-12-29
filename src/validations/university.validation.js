const Joi = require('joi');

const universityBody = {
    name: Joi.string().trim().min(1).required(),
    type: Joi.string().valid('private', 'state', 'centre').required(),
    isActive: Joi.alternatives()
        .try(Joi.boolean(), Joi.string().valid('true', 'false', '1', '0'))
        .optional(),
    courses: Joi.alternatives()
        .try(Joi.array().items(Joi.string()), Joi.string().allow(''))
        .optional(),
    address: Joi.string().trim().min(1).required(),
    educationType: Joi.string().valid('regular', 'distance', 'both').required(),
    isFeatured: Joi.alternatives()
        .try(Joi.boolean(), Joi.string().valid('true', 'false', '1', '0'))
        .optional(),
    logo: Joi.string().allow('').optional(),
};

const createUniversityValidation = {
    body: Joi.object().keys(universityBody),
};

const updateUniversityValidation = {
    params: Joi.object().keys({
        id: Joi.string().required(),
    }),
    body: Joi.object().keys(universityBody),
};

const universityIdValidation = {
    params: Joi.object().keys({
        id: Joi.string().required(),
    }),
};

module.exports = {
    createUniversityValidation,
    updateUniversityValidation,
    universityIdValidation,
};
