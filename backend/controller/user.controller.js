import bcrypt from 'bcryptjs';
import prisma from '../db/db.js';
import { objectIncludesUser } from '../lib/utils/objecstIncludes.js';
import { capacidades } from '../../frontend/src/utils/capacidades.js';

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

export const createUser = async (req, res, next) => {
    const {
        fullName,
        username,
        email,
        password,
        capacidades,
        ativo = true,
        config,
        display_name,
        loja_padrao_id,
        colaboradores
    } = req.body;
    
    let { profile_img } = req.body;

    try {
        // Validate required fields
        if (!username || !email || !password) {
            return res.status(400).json({ error: "Username, email, and password are required" });
        }

        // Validate password length
        if (password.length < 6) {
            return res.status(400).json({ error: "Password must be at least 6 characters long" });
        }

        // Check if user with email already exists
        const existingUser = await prisma.user.findUnique({
            where: {
                email: email
            }
        });

        if (existingUser) {
            return res.status(400).json({ error: "User with this email already exists" });
        }

        // Validate store assignments
        if (!colaboradores || !Array.isArray(colaboradores) || colaboradores.length === 0) {
            return res.status(400).json({ error: "User must be assigned to at least one store" });
        }

        // Validate default store
        if (loja_padrao_id) {
            const storeExists = colaboradores.some(col => col.loja_id === loja_padrao_id);
            if (!storeExists) {
                return res.status(400).json({ error: "Default store must be one of the assigned stores" });
            }
        } else if (colaboradores.length > 0) {
            // If no default store is specified, use the first one
            loja_padrao_id = colaboradores[0].loja_id;
        }

        // Hash password using the same approach as in the existing code
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Prepare capacidades connections
        let capacidadesConnect = [];
        if (capacidades && Array.isArray(capacidades) && capacidades.length > 0) {
            capacidadesConnect = capacidades.map(id => ({ id }));
        }

        // Start a transaction to handle both user creation and LojaFuncionario creation
        const result = await prisma.$transaction(async (prisma) => {
            // 1. Create the user record
            const newUser = await prisma.user.create({
                data: {
                    fullName: fullName || "",
                    username,
                    display_name: display_name || username,
                    email,
                    password: hashedPassword,
                    profile_img: profile_img || "",
                    config: config || {},
                    ativo: ativo === undefined ? true : ativo,
                    loja_padrao_id,
                    capacidades: capacidades && capacidades.length > 0 ? {
                        connect: capacidadesConnect
                    } : undefined
                },
                include: objectIncludesUser,
            });

            // 2. Create LojaFuncionario relationships
            if (colaboradores && Array.isArray(colaboradores)) {
                for (const colaborador of colaboradores) {
                    const { loja_id, funcao_id } = colaborador;
                    
                    if (!loja_id || !funcao_id) {
                        continue; // Skip invalid entries
                    }
                    
                    await prisma.lojaFuncionario.create({
                        data: {
                            user_id: newUser.id,
                            loja_id,
                            funcao_id
                        }
                    });
                }
            }

            return newUser;
        });

        return res.status(201).json(result);
    } catch (error) {
        next(error);
    }
};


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
            include: objectIncludesUser,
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
        
        return res.status(200).json(user);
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
        include:objectIncludesUser,
        omit:{
            password:true,
        }
       
    }).finally(async () => await prisma.$disconnect());
    if (!user) {
        const error =  new Error('User not found');
        next(error);
    }  
    return res.status(200).json(user);
} catch (error) {    
    next(error);
}
};


export const updateUser = async (req, res, next) => {
    const {
        fullName,
        username,
        email,
        currentPassword,
        newPassword,
        capacidadesAdd,
        capacidadesRemove,
        ativo,
        config,
        display_name,
        loja_padrao_id,
        colaboradores
    } = req.body;
     
    let {profileImg} = req.body;

    const {id} = req.body;

    let add, remove;

    try {
        let user = await prisma.user.findUnique({
            where:{
                id:id,
            },
            relationLoadStrategy: "join",
            include: objectIncludesUser,
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Password validation and hashing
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

        // Prepare capacidades updates
        let capacidadesUpdate = {};
   
        if (capacidadesAdd?.length > 0) {
            capacidadesUpdate.connect = capacidadesAdd.map(id => ({ id: id }));
        }
       
        if (capacidadesRemove?.length > 0) {
            capacidadesUpdate.disconnect = capacidadesRemove.map(id => ({ id: id }));
        }

        // Start a transaction to handle both user update and LojaFuncionario updates
        const result = await prisma.$transaction(async (prisma) => {
            // 1. Update the user record
            const updatedUser = await prisma.user.update({
                where: {
                    id: id,
                },
                data: {
                    fullName: fullName || user.fullName,
                    username: username || user.username,
                    display_name: display_name || user.display_name,
                    email: email || user.email,
                    password: user.password,
                    profile_img: profileImg || user.profile_img,
                    config: config || user.config,
                    ativo: ativo === undefined ? user.ativo : ativo,
                    loja_padrao_id: loja_padrao_id || user.loja_padrao_id,
                    capacidades: capacidadesUpdate,
                },
                include: objectIncludesUser,
            });

            // 2. Handle multiple LojaFuncionario relationships
            if (colaboradores && Array.isArray(colaboradores) && colaboradores.length > 0) {
                // First, get all existing LojaFuncionario records for this user
                const existingRecords = await prisma.lojaFuncionario.findMany({
                    where: {
                        user_id: id
                    }
                });
                
                // Create a map of existing records for easy lookup
                const existingRecordsMap = new Map();
                existingRecords.forEach(record => {
                    // Use loja_id as the key for uniqueness
                    existingRecordsMap.set(record.loja_id, record);
                });
                
                // Track which loja_ids are being updated
                const updatedLojaIds = new Set();
                
                // Process each colaborador entry
                for (const colaborador of colaboradores) {
                    const { loja_id, funcao_id } = colaborador;
                    
                    if (!loja_id || !funcao_id) {
                        continue; // Skip invalid entries
                    }
                    
                    updatedLojaIds.add(loja_id);
                    
                    // Check if this loja already exists for the user
                    if (existingRecordsMap.has(loja_id)) {
                        // Update existing record
                        const existingRecord = existingRecordsMap.get(loja_id);
                        await prisma.lojaFuncionario.update({
                            where: {
                                id: existingRecord.id
                            },
                            data: {
                                funcao_id: funcao_id
                            }
                        });
                    } else {
                        // Create new record
                        await prisma.lojaFuncionario.create({
                            data: {
                                user_id: id,
                                loja_id: loja_id,
                                funcao_id: funcao_id
                            }
                        });
                    }
                }
                
                // Delete any records that weren't in the update list
                for (const [lojaId, record] of existingRecordsMap.entries()) {
                    if (!updatedLojaIds.has(lojaId)) {
                        await prisma.lojaFuncionario.delete({
                            where: {
                                id: record.id
                            }
                        });
                    }
                }
            }

            return updatedUser;
        });

        return res.status(200).json(result);
    } catch (error) {
        next(error);
    }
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
        return res.status(200).json({message:"User deleted"});
        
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
        return res.status(200).json({message:"User deleted"});
        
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
            include: objectIncludesUser,
            omit:{
                password:true,
            }
          }).finally(async () => await prisma.$disconnect());
         
          if (!user) {
                const error =  new Error('User not found');
                next(error);
              //return res.status(404).json({ error: "User not found" });
          }  
          return res.status(200).json(user);
      } catch (error) {    
          next(error);
      }
    } else {
      return res.status(401).json({ message: "Not authenticated" });
    }
};

export const currentUserIsAdmin = async (req, res, next) => {
    if (req.userId) {
      try {
          const user = await prisma.user.findUnique({
            where:{
                id:req.userId,
            },
            relationLoadStrategy: "join",
            include: {
                capacidades:true,
                colaboradores:{
                    include:{
                        funcao:true,
                    }
                }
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
          
          if(user.capacidades.some(capacidade => capacidade.codigo === 'ADMIN')){
            return res.status(200).json({isAdmin:true, user:user});
          }else{
            if(user.colaboradores.some(colaborador => colaborador.funcao.codigo === 'ADMIN')){
                return res.status(200).json({isAdmin:true, user:user});
            }else{
                return res.status(200).json({isAdmin:false, user:user});
            }
          }
         
      } catch (error) {    
          next(error);
      }
    } else {
      return res.status(401).json({ message: "Not authenticated" });
    }
};

export const getAllUsers = async (req, res, next) => {
    try {
        const users = await prisma.user.findMany({
            orderBy:[{
                username: "asc",
            }],
            relationLoadStrategy: "join",
            include: objectIncludesUser,
            omit:{
                password:true,
            }
            }).finally(async () => await prisma.$disconnect());

        if(users.length === 0){
            return res.status(200).json(['Nenhum usuario']);
        }
        return res.status(200).json(users);
        
    } catch (error) {
        next(error);
       
    }
};

export const getAllUsersInternal = async (req, res, next) => {
    try {
        const users = await prisma.user.findMany({
            orderBy:[{
                username: "asc",
            }],
            relationLoadStrategy: "join",
            include: objectIncludesUser,
            omit:{
                password:true,
            }
            }).finally(async () => await prisma.$disconnect());

        if(users.length === 0){
            return [];
        }
        return users;
        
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
             relationLoadStrategy: "join",
             include: 
             {
                capacidades: true,
                colaboradores:{
                    include:{
                        funcao:true,
                        loja:true,
                    }
                } 
            },
             omit:{
                 password:true,
                 microsoft_id:true,
                 google_id:true,
                 config:true,
                 registrado :true,
                 created_at:true,
                 updated_at:true,
             }
          
        }).finally(async () => await prisma.$disconnect());

        if(users.length === 0){
            return res.status(200).json(['Nenhum usuario']);
        }
        return res.status(200).json(users);

    } catch (error) {
        next(error);
    }
};
