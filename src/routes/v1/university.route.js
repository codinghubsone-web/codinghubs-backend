const express = require('express');
const router = express.Router();
const auth = require('../../middlewares/auth.middleware');
const validate = require('../../middlewares/validate.middleware');
const { uploadUniversityLogo } = require('../../middlewares/upload.middleware');
const { universityValidation } = require('../../validations');
const universityController = require('../../controllers/university.controller');

router
    .route('/')
    .get(universityController.getAllUniversities)
    .post(
        auth,
        uploadUniversityLogo,
        validate(universityValidation.createUniversityValidation),
        universityController.createUniversity,
    );

router
    .route('/featured/:id')
    .patch(
        auth,
        validate(universityValidation.universityIdValidation),
        universityController.toggleUniversityFeatured,
    );

router
    .route('/:id')
    .get(validate(universityValidation.universityIdValidation), universityController.getUniversityById)
    .put(
        auth,
        uploadUniversityLogo,
        validate(universityValidation.updateUniversityValidation),
        universityController.updateUniversity,
    )
    .delete(
        auth,
        validate(universityValidation.universityIdValidation),
        universityController.deleteUniversity,
    )
    .patch(
        auth,
        validate(universityValidation.universityIdValidation),
        universityController.toggleUniversityStatus,
    );

module.exports = router;
