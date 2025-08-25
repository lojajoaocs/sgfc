import express from 'express';
import passport from 'passport';
import { registerUser } from '../../controller/user.controller.js';
import { generateToken } from '../../middleware/auth.js';
import prisma from '../../db/db.js';

const router = express.Router();

router.get('/', (req, res) => {
  return res.send('<a href="/api/ga/auth/google">Authenticate with Google</a>');
});

router.get('/auth/google', passport.authenticate('google'));

router.get('/callback', passport.authenticate('google', {
  failureRedirect: "/api/ga/failure",
}),
  async (req, res, next) => {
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

/* (req, res) => {
   const token = jwt.sign(
     { user: req.user },
     process.env.JWT_SECRET || '',
     { expiresIn: "1h" },
   );
   res.cookie('jwtToken', token);
   res.redirect("http://localhost:3000")
 }
 */
router.get('/failure', (req, res) => {
  return res.send('Something wrong happen');
});

export default router;
