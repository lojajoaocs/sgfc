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
      }).finally(async () => await prisma.$disconnect());

      if (!user) {
        userReturn = await registerUser(req, res);
        req.user.id = userReturn.id;
      } else {
        req.user.id = user.id;
      }

      const token = generateToken(req.user.id);

      // Set cookie for subsequent API calls
      res.cookie('jwt', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      // Redirect to frontend with token
      const frontendUrl = process.env.NODE_ENV === 'production' 
        ? (process.env.CLIENT_URL || "https://sistemagfc-1.onrender.com")
        : "http://localhost:3000";
      res.redirect(`${frontendUrl}/?token=${token}`);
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
