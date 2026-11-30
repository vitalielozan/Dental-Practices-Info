import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { OWN_USER_FIELDS } from '../services/userSerializer.js';

export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, no token!' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = await User.findById(decoded.id).select(OWN_USER_FIELDS);
    if (!req.user) {
      return res.status(401).json({ message: 'User not found' });
    }

    next();
  } catch {
    return res
      .status(401)
      .json({ message: 'Not authorized, token invalid or expired' });
  }
}
