import prisma from "../db/db.js";
import { generateToken } from "../middleware/auth.js";
import bcrypt from "bcryptjs";

export const signup = async (req, res, next) => {
   try {
      const { username, email, password } = req.body;

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
         return res.status(400).json({ error: "Invalid email format" });
      }

      const existingUser = await prisma.user.findUnique({
         where: {
            username: username,
         }
      });
      if (existingUser) {
         const error = new Error('Username is already taken');
         next(error);
      }

      const existingMail = await prisma.user.findUnique({
         where: {
            email: email,
         }
      })
      if (existingMail) {
         prisma.finally(async () => await prisma.$disconnect());
         return res.status(400).json({ error: "Email is already taken" });
      }

      if (password.length < 6) {
         prisma.finally(async () => await prisma.$disconnect());
         return res.status(400).json({ error: "Password must be at least 6 characters long" });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const newUser = await prisma.user.create({
         data: {
            fullName: 'fullName',
            username: username,
            email: email,
            password: hashedPassword,
         },
      }).finally(async () => await prisma.$disconnect());


      const token = generateToken(newUser);
      res.cookie('jwt', token, {
         httpOnly: true,
         secure: process.env.NODE_ENV === 'production',
      });
      return res.status(201).json({ token });
      //res.redirect('/protected')  

   } catch (error) {
      next(error);

   }

};

export const login = async (req, res, next) => {
   try {
      const { password, email } = req.body;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
         return res.status(400).json({ error: "Invalid email format" });
      }

      if (password.length < 6) {
         return res.status(400).json({ error: "Password must be at least 6 characters long" });
      }

      const user = await prisma.user.findUnique({
         where: {
            email: email,
         },
         relationLoadStrategy: "join",
         include: {
            capacidades: true,
            colaboradores: {
               include: {
                  loja: true,
                  funcao: true,
               }
            },

         },
      })
      if (!user) {
         async () => await prisma.$disconnect();
         return res.status(400).json({ error: "Invalid credentials, email is incorrect" });
      };

      if (user.ativo === false) {
         async () => await prisma.$disconnect();
         return res.status(400).json({ error: "Usuário esta inativo" });
      }

      const isPasswordCorrect = await bcrypt.compare(password, user?.password || "");

      if (!isPasswordCorrect) {
         async () => await prisma.$disconnect();
         return res.status(400).json({ error: "Invalid credentials, password is incorrect" });
      };

      //req.user = user;
      //const token = generateTokenAndSetCookie(user,res);
      user.password = undefined; // Remove o password do usuario antes de enviar a resposta;
      
      // Check if user is admin
      console.log('User capacidades:', user.capacidades?.map(c => c.codigo));
      const isAdmin = user.capacidades?.some(cap => cap.codigo === 'ADMIN')|| false;
      console.log('Is Admin:', isAdmin);
      
      const token = generateToken(user.id);
      res.cookie('jwt', token, {
         httpOnly: true,
         secure: process.env.NODE_ENV === 'production',
      });

      return res.status(200).json({
         token: token,
         user: {
            id: user.id,
            username: user.username,
            email: user.email,
            fullName: user.fullName,
            ativo: user.ativo,
            profile_img: user.profile_img,
            capacidades: user.capacidades,
            colaboradores: user.colaboradores
         },
         isAdmin: isAdmin,
         redirectTo: isAdmin ? '/admin' : '/home'
      });

   } catch (error) {
      next(error);
   };
};

export const logout = async (req, res, next) => {
   req.logout(function (err) {
      if (err) {
         return next(err);
      }
      res.cookie() ? res.cookie('jwt', '', { maxage: 0 }) : res.cookie();
      res.clearCookie('token');
      res.clearCookie('jwt');
      req.session.destroy();
      res.redirect('/');
   });
};




