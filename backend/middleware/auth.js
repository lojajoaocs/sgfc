import jwt from 'jsonwebtoken';
import passport from 'passport';
import { logout } from './../controller/auth.controller.js';
import prisma from '../db/db.js';

export const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: '7d',
    });
};

export const authenticateJWT = passport.authenticate('jwt', { session: false });

export const validateToken = (req, res, next) => {
  // Check for token in Authorization header first, then in cookies
  let token = null;
  
  // Check Authorization header (Bearer token)
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }
  
  // Fallback to cookie if no header token
  if (!token) {
    token = req.cookies.jwt;
  }
  
  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id };
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

export const userAtivo = async (req, res, next) => {
  next()
  /* if (req.userId) {
    try {
        const user = await prisma.user.findUnique({
          where:{
              id:req.userId,
          }         
        }).finally(async () => await prisma.$disconnect());
       
        if (!user) {
              const error =  new Error('User not found');
              next(error);
            //return res.status(404).json({ error: "User not found" });
        }
        if(user.ativo === false){
          logout(req, res, next);
          return res.status(404).json({ error: "Usuario desativado" });
        }else{
          next()  
        }
      } catch (error) {    
          next(error);
      }
    } */
  
};