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