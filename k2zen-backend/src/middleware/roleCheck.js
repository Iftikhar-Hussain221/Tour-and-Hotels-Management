const AppError = require('../utils/AppError');
const { ROLES, ROLE_PERMISSIONS } = require('../constants/roles');

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }

    next();
  };
};

const checkPermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }

    const userPermissions = ROLE_PERMISSIONS[req.user.role] || [];

    if (!userPermissions.includes(permission)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }

    next();
  };
};

// Check if user is accessing their own resource
const checkOwnership = (model) => {
  return async (req, res, next) => {
    try {
      const resourceId = req.params.id;
      const userId = req.user.id;

      const resource = await model.findById(resourceId);

      if (!resource) {
        return next(new AppError('Resource not found', 404));
      }

      // Admin can access any resource
      if (req.user.role === 'admin') {
        return next();
      }

      // Check different ownership scenarios
      if (resource.user && resource.user.toString() === userId) {
        return next();
      }

      if (resource.partner && resource.partner.toString() === userId) {
        return next();
      }

      if (resource.createdBy && resource.createdBy.toString() === userId) {
        return next();
      }

      return next(new AppError('You do not have permission to access this resource', 403));
    } catch (error) {
      next(error);
    }
  };
};

// Check if user is partner and owns the resource
const checkPartnerOwnership = (type) => {
  return async (req, res, next) => {
    try {
      const resourceId = req.params.id;
      const userId = req.user.id;

      let Model;
      if (type === 'hotel') {
        Model = require('../models/Hotel');
      } else if (type === 'car') {
        Model = require('../models/Car');
      } else {
        return next(new AppError('Invalid resource type', 400));
      }

      const resource = await Model.findById(resourceId);

      if (!resource) {
        return next(new AppError('Resource not found', 404));
      }

      // Admin can access any resource
      if (req.user.role === 'admin') {
        return next();
      }

      // Check if partner owns the resource
      if (resource.partner && resource.partner.toString() === userId) {
        return next();
      }

      return next(new AppError('You do not own this resource', 403));
    } catch (error) {
      next(error);
    }
  };
};

module.exports = { authorize, checkPermission, checkOwnership, checkPartnerOwnership };