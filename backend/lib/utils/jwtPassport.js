import passport from 'passport';
import { Strategy as JwtStrategy } from 'passport-jwt';
import prisma from '../../db/db.js';

const cookieExtractor = (req) => {
    let token = null;
    if (req && req.cookies) token = req.cookies['jwt'];
    return token;
  };
  
  const jwtOptions = {
    jwtFromRequest: cookieExtractor,
    secretOrKey: process.env.JWT_SECRET,
  };
  
  passport.use(
    new JwtStrategy(jwtOptions, async (payload, done) => {
      try {
        const user =  await prisma.user.findUnique({
            where:{
                id:id,
            },
        }).finally(async () => await prisma.$disconnect());

        if (user) return done(null, user);

        return done(null, false);
        
      } catch (error) {
        return done(error, false);
      }
    })
  );