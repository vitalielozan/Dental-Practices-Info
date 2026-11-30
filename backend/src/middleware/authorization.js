import mongoose from 'mongoose';

export const isObjectId = (value) =>
  typeof value === 'string' && /^[a-f\d]{24}$/i.test(value) && mongoose.Types.ObjectId.isValid(value);

export const sameId = (left, right) => String(left).toLowerCase() === String(right).toLowerCase();

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    next();
  };
}

export function validateObjectId(param) {
  return (req, res, next) => {
    if (!isObjectId(req.params[param])) {
      return res.status(400).json({ message: 'Invalid identifier' });
    }
    next();
  };
}

export function validateBodyObjectId(field) {
  return (req, res, next) => {
    if (!isObjectId(req.body?.[field])) {
      return res.status(400).json({ message: 'Invalid identifier' });
    }
    next();
  };
}

export function hasOnlyFields(value, fields) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every((key) => fields.includes(key));
}
