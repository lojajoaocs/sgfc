import bcrypt from 'bcryptjs';
import { generateToken } from "../middleware/auth.js";
import prisma from '../db/db.js';

export const registerUser = async (req, res, next) => {
    try {
        
        let googleId, microsoftId, profileImg = '';

        const user = req.user;
        
        req.user.provider === "google" ? googleId = req.user.id : (microsoftId = req.user.id || '');
        req.user.provider === "google" ? profileImg = user.photos[0].value : profileImg = '';
        
        const email = user.emails[0].value;
        const displayName = req.user.displayName
        const salt = await bcrypt.genSalt(10);
        const password = Math.round().toString(36).slice(-8)+Math.round().toString(36)
        const hashedPassword = await bcrypt.hash(password,salt);
               
        const newUser = prisma.user.create({
            data:{
                username : displayName,
                email : email,
                password:hashedPassword,
                profile_img: profileImg,                
                google_id:googleId,
                microsoft_id:microsoftId,
            },
        }).finally(async () => await prisma.$disconnect());
           
      /*   const token = generateToken(user);
            res.cookie('jwt', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
        });

        res.status(200).json({token}); */
        return newUser;

   } catch (error) {
        console.log('Erro no registerUser',error);
        //next(error);
   }

}

export const getUserProfileMail = async (req, res, next) => {
        const  { email } = req.body;
    try {
        const user = await prisma.user.findUnique({
            where:{
                email:email,
            },
            relationLoadStrategy: "join",
            include:{
                metaIndividual:true,
                capacidades:true,
                registrosCaixas:true,
                registrosDespesas:true,
                vendasDiretasColaboradores:{
                    include:{
                        vendaDireta:true,
                        funcao:true,
                    }
                },
                pontosExtrasColaboradores:{
                    include:{
                        pontoExtra:true,
                        funcao:true,
                    }
                },
                colaboradores:{
                    include:{
                        loja:true,
                        funcao:true,
                    }
                },
             
            },
            omit:{
                password:true,
            }
        }).finally(async () => await prisma.$disconnect());
        if (!user) {
            const error =  new Error('User not found');
            next(error);
           /*  (async () => await prisma.$disconnect());
            return res.status(404).json({ error: "User not found" }); */
        }  
        res.status(200).json(user);
    } catch (error) {    
        next(error);
    }
};

export const getUserProfileId = async (req, res, next) => {
    const  { id: id } = req.body;
    
try {
    const user = await prisma.user.findUnique({
        where:{
            id:id,
        },
        relationLoadStrategy: "join",
        include:{
            metaIndividual:true,
            capacidades:true,
            registrosCaixas:true,
            registrosDespesas:true,
            vendasDiretasColaboradores:{
                include:{
                    vendaDireta:true,
                    funcao:true,
                }
            },
            pontosExtrasColaboradores:{
                include:{
                    pontoExtra:true,
                    funcao:true,
                }
            },
            colaboradores:{
                include:{
                    loja:true,
                    funcao:true,
                }
            },
         
        },
        omit:{
            password:true,
        }
       
    }).finally(async () => await prisma.$disconnect());
    if (!user) {
        const error =  new Error('User not found');
        next(error);
    }  
    res.status(200).json(user);
} catch (error) {    
    next(error);
}
};

/**
 * Updates a user's profile information, including name, username, email, password, and other user-specific data.
 *
 * @param {Object} req - The HTTP request object.
 * @param {Object} req.body - The request body containing the user profile update data.
 * @param {string} req.body.fullName - The user's full name.
 * @param {string} req.body.username - The user's username.
 * @param {string} req.body.email - The user's email address.
 * @param {string} req.body.currentPassword - The user's current password (required if updating the password).
 * @param {string} req.body.newPassword - The user's new password (required if updating the password).
 * @param {Array} req.body.capacidades - An array of the user's capabilities.
 * @param {boolean} req.body.ativo - The user's active status.
 * @param {string} req.body.profileImg - The user's profile image.
 * @param {Object} res - The HTTP response object.
 * @param {Function} next - The next middleware function.
 * @returns {Promise<Object>} - The updated user object.
 */
export const updateUser = async (req, res, next) => {
    const { fullName, username, email, currentPassword, newPassword, capacidades, ativo } = req.body;
    let config = {};
   /*  if(lojaPadrao) {
        config = {
            loja_padrao: lojaPadrao,
        }
    } */
    let {profileImg} = req.body;

    const {id: id} = req.body;

    try {
        let user = await prisma.user.findUnique({
            where:{
                id:id,
            },
        });
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        if((!newPassword && currentPassword) || (!currentPassword && newPassword)){
            return res.status(400).json({error:"Please provide current password and new password"});
        }
        if(currentPassword && newPassword){
            const isMatch = await bcrypt.compare(currentPassword, user.password);
            if(!isMatch){
                return res.status(400).json({error:"Invalid password "});
            }
            if(newPassword.length < 6){
                return res.status(400).json({error:"Password must be at least 6 characters long"});
            }
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(newPassword, salt);
        }

        /* if(capacidades.length > 1){
            user = await prisma.user.updateMany({
                where:{
                    id:id,
                },
                data:{
                       capacidades: {
                        connectOrCreate: capacidades,
                        where: {
                            id: capacidades.id,
                        }
                    }
                },
            });
           
        } */

        user = await prisma.user.update({
            where:{
                id:id,
            },
            data:{
                fullName : fullName || user.fullName,
                username: username || user.username,
                email : email || user.email,
                password: user.password,
                profile_img: profileImg || user.profile_img,
                config :  config || user.config,
                ativo : ativo || user.ativo,
                capacidades: {
                    connect: capacidades.map(id => ({
                        id: id
                    }))
                }
            },
            omit:{
                password:true,
            }
        }).finally(async () => await prisma.$disconnect());

        /*user.password = null; // pass should be null in response
        Use connect to add new relationships
        Use disconnect to remove specific relationships
        Use set to replace all relationships at once
        capacidades: {
                disconnect: capacidadesToRemove.map(cap => ({ id: cap.id }))
            }
        capacidades: {
            set: capacidades.map(cap => ({ id: cap.id }))
        }*/

        return res.status(200).json(user);
      
    } catch (error) {
        next(error);
     
    }
      /* if(profileImg){
            if(user.profileImg){
                await cloudinary.uploader.destroy(user.profileImg.split("/").pop().split(".")[0]);
            }
            const uploadedResponse = await cloudinary.uploader.upload(profileImg);
            profileImg = uploadedResponse.secure_url;
        }

        if(coverImg){
            if(coverImg){
                await cloudinary.uploader.destroy(user.coverImg.split("/").pop().split(".")[0]);
            }    
            const uploadedResponse = await cloudinary.uploader.upload(coverImg);
            coverImg = uploadedResponse.secure_url;
        }
 */
};

export const deleteUser = async (req, res, next) => {
    try {
        const id = req.body.id;
        const currentUserId= req.userId;
        if(id === currentUserId){
            return res.status(404).json({error:"You cant delete yourself"});
        }
        
        await prisma.user.delete({
            where:{
                id:id,
            },
        }).finally(async () => await prisma.$disconnect());
        res.status(200).json({message:"User deleted"});
        
    } catch (error) {
        next(error);
       /*  console.log("Error in deleteUser userController", error);
        return res.status(500).json({ error: "Internal Server error" + error }); */
    }
};

export const deleteCurrentUser = async (req, res, next) => {
    try {
        const currentUserId= req.userId;
        prisma.user.delete({
            where:{
                id:currentUserId,
            },
        });
        res.status(200).json({message:"User deleted"});
        
    } catch (error) {
        next(error);
    }
};

export const getCurrentUser = async (req, res, next) => {
    if (req.userId) {
      try {
          const user = await prisma.user.findUnique({
              where:{
                  id:req.userId,
              },
              relationLoadStrategy: "join",
              include:{
                metaIndividual:true,
                capacidades:true,
                registrosCaixas:true,
                registrosDespesas:true,
                vendasDiretasColaboradores:{
                    include:{
                        vendaDireta:true,
                        funcao:true,
                    }
                },
                pontosExtrasColaboradores:{
                    include:{
                        pontoExtra:true,
                        funcao:true,
                    }
                },
                colaboradores:{
                    include:{
                        loja:true,
                        funcao:true,
                    }
                },
             
            },
            omit:{
                password:true,
            }
          }).finally(async () => await prisma.$disconnect());
         
          if (!user) {
                const error =  new Error('User not found');
                next(error);
              //return res.status(404).json({ error: "User not found" });
          }  
          res.status(200).json(user);
      } catch (error) {    
          next(error);
      }
    } else {
      res.status(401).json({ message: "Not authenticated" });
    }
};

export const getAllUsers = async (req, res, next) => {
    try {
        const users = await prisma.user.findMany({
            orderBy:[{
                username: "asc",
            }],
            relationLoadStrategy: "join",
            include:{
                metaIndividual:true,
                capacidades:true,
                registrosCaixas:true,
                registrosDespesas:true,
                vendasDiretasColaboradores:{
                    include:{
                        vendaDireta:true,
                        funcao:true,
                    }
                },
                pontosExtrasColaboradores:{
                    include:{
                        pontoExtra:true,
                        funcao:true,
                    }
                },
                colaboradores:{
                    include:{
                        loja:true,
                        funcao:true,
                    }
                },
             
            },
            omit:{
                password:true,
            }
            }).finally(async () => await prisma.$disconnect());

        if(users.length === 0){
            return res.status(200).json(['Nenhum usuario']);
        }
        res.status(200).json(users);
        
    } catch (error) {
        next(error);
       
    }
};

export const getAllUsersTable = async (req, res, next) => {
    try {
        const users = await prisma.user.findMany({
            orderBy:[{
                username: "asc",
            }],
            select:{
                id:true,
                username:true,
                fullName:true,
                email:true,
                display_name:true,
                profile_img:true,
                ativo:true,
            },
           /*  relationLoadStrategy: "join",
            include:{
                metaIndividual:true,
                capacidades:true,
                registrosCaixas:true,
                registrosDespesas:true,
                vendasDiretasColaboradores:{
                    include:{
                        vendaDireta:true,
                        funcao:true,
                    }
                },
                pontosExtrasColaboradores:{
                    include:{
                        pontoExtra:true,
                        funcao:true,
                    }
                },
                colaboradores:{
                    include:{
                        loja:true,
                        funcao:true,
                    }
                },
             
            }, */
             /* omit:{
                password:true,
            }  */
          
            }).finally(async () => await prisma.$disconnect());

        if(users.length === 0){
            return res.status(200).json(['Nenhum usuario']);
        }
        res.status(200).json(users);

    } catch (error) {
        next(error);
    }
};

export const removeCapacidade = async (req, res, next) => {
    const userId = req.userId;
    const capacidadesids = req.body;
    
    //const capacidadeId = req.body;
    try {
        const user = await Usuario.findById(userId);
        if(user.capacidades.includes(capacidadeId)){
            user.updateMany({_id:userId},{$pull:{capacidades: capacidadesids}});
            res.status(200).json(user);
        }else{
            return res.status(400).json({error :"Capacidade não encontrada para este usuario"});
        }

            
    } catch (error) {
        next(error);
       
    }
};