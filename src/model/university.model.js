const mongoose = require('mongoose');

const universitySchema = new mongoose.Schema(
    {
        logo: {
            type: String,
            default: '',
            trim: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        type: {
            type: String,
            enum: ['private', 'state', 'centre'],
            required: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        courses: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Course',
            },
        ],
        address: {
            type: String,
            required: true,
            trim: true,
        },
        educationType: {
            type: String,
            enum: ['regular', 'distance', 'both'],
            required: true,
        },
        isFeatured: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true },
);

const University = mongoose.model('University', universitySchema);

module.exports = University;
