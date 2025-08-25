import express from 'express';
import passport from 'passport';
import { registerUser } from '../../controller/user.controller.js';
import prisma from '../../db/db.js';
import { generateToken } from '../../middleware/auth.js';

const router = express.Router();

router.get('/', (req, res) => {
  return res.send('<a href="/api/ma/auth/microsoft">Authenticate with Microsoft</a>');
});

router.get('/auth/microsoft', passport.authenticate('microsoft'));

router.get('/callback', passport.authenticate('microsoft', {
  failureRedirect: "/api/ma/failure",
}),
  async (req, res) => {
    try {
      const email = req.user.emails[0].value;
      const user = await prisma.user.findUnique({
        where: {
          email: email,
        },
        include: {
          capacidades: true,
          colaboradores: {
            include: {
              loja: true,
              funcao: true,
            }
          }
        }
      }).finally(async () => await prisma.$disconnect());

      let finalUser = user;
      if (!user) {
        userReturn = await registerUser(req, res);
        req.user.id = userReturn.id;
        finalUser = userReturn;
      } else {
        req.user.id = user.id;
      }

      // Check if user is active
      if (finalUser && finalUser.ativo === false) {
        return res.redirect(`${process.env.NODE_ENV === 'production' 
          ? (process.env.CLIENT_URL || "https://sistemagfc-1.onrender.com")
          : "http://localhost:3000"}/?error=${encodeURIComponent('User is inactive')}`);
      }

      // Check if user is admin
      console.log('OAuth User capacidades:', finalUser?.capacidades?.map(c => c.codigo));
      const isAdmin = finalUser?.capacidades?.some(cap => cap.codigo === 'ADMIN') || false;
      console.log('OAuth Is Admin:', isAdmin);
      const redirectTo = isAdmin ? '/admin' : '/home';

      const token = generateToken(req.user.id);

      // Set cookie for subsequent API calls
      res.cookie('jwt', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      // Redirect to frontend with token and admin info
      const frontendUrl = process.env.NODE_ENV === 'production' 
        ? (process.env.CLIENT_URL || "https://sistemagfc-1.onrender.com")
        : "http://localhost:3000";
      res.redirect(`${frontendUrl}/?token=${token}&isAdmin=${isAdmin}&redirectTo=${encodeURIComponent(redirectTo)}`);
    } catch (error) {
      next(error);
    };
  });


/* router.get('/auth/microsoft/callback', passport.authenticate('microsoft',{
    //successRedirect:"/protected",
    failureRedirect:"/failure",
}),
    async (req, res) => {
        let userReturn;
        try {
            const email = req.user.emails[0].value;
            const user = await prisma.user.findUnique({
                where:{
                    email:email,
                },
              }).finally(async () => await prisma.$disconnect());
        
            if(!user){
              userReturn = await registerUser(req,res);
              req.user = userReturn
            }else{
              req.user.id = user.id;
            }
        
            const token = generateToken(req.user.id);
            res.cookie('jwt', token, {
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
            });

            return res.status(200).json({token});
        
        } catch (error) {
            console.log('Erro no callback do Microsoft',error);
            //next(error);
        };
    }
); */

router.get('/api/ma/failure', (req, res) => {
  res.send('Something wrong happen', res);
});

export default router;