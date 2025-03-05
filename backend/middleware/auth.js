import jwt from 'jsonwebtoken';
import passport from 'passport';

export const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: '7d',
    });
};

export const authenticateJWT = passport.authenticate('jwt', { session: false });

export const validateToken = (req, res, next) => {
  const token =req.cookies.jwt;
  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    //req.user = decoded;
    req.userId=decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};