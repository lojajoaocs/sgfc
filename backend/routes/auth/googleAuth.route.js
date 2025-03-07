import express from 'express';
import passport from 'passport';
import { registerUser } from '../../controller/user.controller.js';
import { generateToken } from './../../middleware/auth.js';
import prisma from '../../db/db.js';

const router = express.Router();

router.get('/',(req,res) => {
    return res.send('<a href="/api/ga/auth/google">Authenticate with Google</a>');
});

router.get('/auth/google', passport.authenticate('google'));

router.get('/auth/google/callback', passport.authenticate('google',{
    //successRedirect:"/protected",
    failureRedirect:"/api/ga/failure",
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
            //res.redirect(process.env.CLIENT_URL);
            // Redireciona pro front passando o token /callback-login-front?token={token}
            // res.redirect('/protected');
            return res.status(200).json({token});
           
        } catch (error) {
            next(error);
            
        };
         
      }
    /*(req, res) => {
      const token = generateToken(req.user._id);
      res.json({ token });
      //res.redirect(`/protected?token=${token}`);
      //res.redirect('/protected');
    } */
);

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
router.get('/failure', (req,res)=>{
   return res.send('Something wrong happen');
});

export default router;
