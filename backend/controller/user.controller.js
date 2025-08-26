import bcrypt from 'bcryptjs';
import prisma from '../db/db.js';
import { objectIncludesUser } from '../lib/utils/objecstIncludes.js';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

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

    let profile_img = '';

    // Parse ativo to boolean if it's a string
    const parsedAtivo = typeof ativo === 'string' 
        ? ativo.toLowerCase() === 'true' 
        : Boolean(ativo);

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
        
        // Parse colaboradores if it's a string
        let parsedColaboradores = colaboradores;
        if (typeof colaboradores === 'string') {
            try {
                parsedColaboradores = JSON.parse(colaboradores);
            } catch (error) {
                console.error('❌ JSON Parse Error:', error.message);
                return res.status(400).json({ error: `Invalid colaboradores format: ${error.message}` });
            }
        }
        
        // Validate store assignments
        if (!parsedColaboradores || !Array.isArray(parsedColaboradores) || parsedColaboradores.length === 0) {
            return res.status(400).json({ error: "User must be assigned to at least one store" });
        }

        // Validate default store
        if (loja_padrao_id) {
            const storeExists = parsedColaboradores.some(col => col.loja_id === loja_padrao_id);
            if (!storeExists) {
                return res.status(400).json({ error: "Default store must be one of the assigned stores" });
            }
        } else if (parsedColaboradores.length > 0) {
            // If no default store is specified, use the first one
            loja_padrao_id = parsedColaboradores[0].loja_id;
        }

        if (req.file) {
            const result = await uploadToCloudinary(req.file, 'profile_images');
            profile_img = result.public_id;
        } else if (req.body.profile_img) {
            // If profile_img is provided as a string (e.g., existing Cloudinary ID)
            profile_img = req.body.profile_img;
        }



        // Hash password using the same approach as in the existing code
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Parse capacidades if it's a string
        let parsedCapacidades = capacidades;
        if (typeof capacidades === 'string' && capacidades) {
            try {
                parsedCapacidades = JSON.parse(capacidades);
            } catch (error) {
                return res.status(400).json({ error: "Invalid capacidades format" });
            }
        }

        // Prepare capacidades connections
        let capacidadesConnect = [];
        if (parsedCapacidades && Array.isArray(parsedCapacidades) && parsedCapacidades.length > 0) {
            capacidadesConnect = parsedCapacidades.map(id => ({ id }));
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
                    ativo: parsedAtivo,
                    loja_padrao_id,
                    capacidades: parsedCapacidades && parsedCapacidades.length > 0 ? {
                        connect: capacidadesConnect
                    } : undefined
                },
                include: objectIncludesUser,
            });

            // 2. Create LojaFuncionario relationships and check for admin function
            let hasAdminFunction = false;
            if (parsedColaboradores && Array.isArray(parsedColaboradores)) {
                for (const colaborador of parsedColaboradores) {
                    const { loja_id, funcao_id } = colaborador;

                    if (!loja_id || !funcao_id) {
                        continue; // Skip invalid entries
                    }

                    // Check if this function is an admin function
                    const funcao = await prisma.funcao.findUnique({
                        where: { id: funcao_id }
                    });
                    
                    if (funcao && (funcao.codigo === 'ADMIN' || funcao.nome === 'Administrador')) {
                        hasAdminFunction = true;
                    }

                    await prisma.loja_funcionario.create({
                        data: {
                            user_id: newUser.id,
                            loja_id,
                            funcao_id
                        }
                    });
                }
            }

            // 3. If user has admin function, add ADMIN capacity
            if (hasAdminFunction) {
                const adminCapacity = await prisma.capacidade.findFirst({
                    where: { codigo: 'ADMIN' }
                });
                
                if (adminCapacity) {
                    await prisma.user.update({
                        where: { id: newUser.id },
                        data: {
                            capacidades: {
                                connect: { id: adminCapacity.id }
                            }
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
        const password = Math.round().toString(36).slice(-8) + Math.round().toString(36)
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = prisma.user.create({
            data: {
                username: displayName,
                email: email,
                password: hashedPassword,
                profile_img: profileImg,
                google_id: googleId,
                microsoft_id: microsoftId,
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
        console.log('Erro no registerUser', error);
        //next(error);
    }

}

export const getUserProfileMail = async (req, res, next) => {
    const { email } = req.body;
    try {
        const user = await prisma.user.findUnique({
            where: {
                email: email,
            },
            relationLoadStrategy: "join",
            include: objectIncludesUser,
            omit: {
                password: true,
            }
        }).finally(async () => await prisma.$disconnect());
        if (!user) {
            const error = new Error('User not found');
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
    const { id: id } = req.body;

    try {
        const user = await prisma.user.findUnique({
            where: {
                id: id,
            },
            relationLoadStrategy: "join",
            include: objectIncludesUser,
            omit: {
                password: true,
            }

        }).finally(async () => await prisma.$disconnect());
        if (!user) {
            const error = new Error('User not found');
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
        config,
        display_name,
        loja_padrao_id,
        colaboradores,
        pontosExtrasFuncionarios,
        vendasCorporativasFuncionarios
    } = req.body;

    // Parse colaboradores if it's a string
    let parsedColaboradores = colaboradores;
    if (typeof colaboradores === 'string') {
        try {
            parsedColaboradores = JSON.parse(colaboradores);

        } catch (error) {
            console.error('❌ JSON Parse Error:', error.message);
            return res.status(400).json({ error: `Invalid colaboradores format: ${error.message}` });
        }
    }

    // ativo will be parsed directly where needed

    const { id } = req.body;

    try {
        let user = await prisma.user.findUnique({
            where: {
                id: id,
            },
            relationLoadStrategy: "join",
            include: objectIncludesUser,
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        let profileImg = user.profile_img;
        if (req.file) {
            // Delete old image if exists
            if (user.profile_img && !user.profile_img.includes('http')) {
                await deleteFromCloudinary(user.profile_img);
            }

            // Upload new image
            const result = await uploadToCloudinary(req.file, 'profile_images');
            profileImg = result.public_id;
        } else if (req.body.profile_img !== undefined) {
            // If profile_img is explicitly provided (or empty to remove)
            profileImg = req.body.profile_img;
        }

        // Password validation and hashing
        if ((!newPassword && currentPassword) || (!currentPassword && newPassword)) {
            return res.status(400).json({ error: "Please provide current password and new password" });
        }

        if (currentPassword && newPassword) {
            const isMatch = await bcrypt.compare(currentPassword, user.password);
            if (!isMatch) {
                return res.status(400).json({ error: "Invalid password " });
            }
            if (newPassword.length < 6) {
                return res.status(400).json({ error: "Password must be at least 6 characters long" });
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

        // Start a transaction to handle both user update and relationship updates
        const result = await prisma.$transaction(async (prisma) => {
            // 1. Update the user record (as before)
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
                    ativo: req.body.ativo !== undefined 
                        ? (req.body.ativo === 'true' || req.body.ativo === '1' || req.body.ativo === true)
                        : user.ativo,
                    loja_padrao_id: loja_padrao_id || user.loja_padrao_id,
                    capacidades: capacidadesUpdate,
                },
                include: objectIncludesUser,
            })
            // 2. Handle LojaFuncionario relationships (as before)

            if (parsedColaboradores && Array.isArray(parsedColaboradores) && parsedColaboradores.length > 0) {
                // First, get all existing LojaFuncionario records for this user
                const existingRecords = await prisma.loja_funcionario.findMany({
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
                for (const colaborador of parsedColaboradores) {
                    const { loja_id, funcao_id } = colaborador;

                    if (!loja_id || !funcao_id) {
                        continue; // Skip invalid entries
                    }

                    updatedLojaIds.add(loja_id);

                    // Check if this loja already exists for the user
                    if (existingRecordsMap.has(loja_id)) {
                        // Update existing record
                        const existingRecord = existingRecordsMap.get(loja_id);
                        await prisma.loja_funcionario.update({
                            where: {
                                id: existingRecord.id
                            },
                            data: {
                                funcao_id: funcao_id
                            }
                        });
                    } else {
                        // Create new record
                        await prisma.loja_funcionario.create({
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
                        await prisma.loja_funcionario.delete({
                            where: {
                                id: record.id
                            }
                        });
                    }
                }
                
                // Check if user should have ADMIN capacity based on function
                if (parsedColaboradores && Array.isArray(parsedColaboradores)) {
                    let shouldHaveAdminCapacity = false;
                    
                    for (const colaborador of parsedColaboradores) {
                        const { funcao_id } = colaborador;
                        if (!funcao_id) continue;
                        
                        const funcao = await prisma.funcao.findUnique({
                            where: { id: funcao_id }
                        });
                        
                        if (funcao && (funcao.codigo === 'ADMIN' || funcao.nome === 'Administrador')) {
                            shouldHaveAdminCapacity = true;
                            break;
                        }
                    }
                    
                    // Get admin capacity
                    const adminCapacity = await prisma.capacidade.findFirst({
                        where: { codigo: 'ADMIN' }
                    });
                    
                    if (adminCapacity) {
                        // Check if user currently has admin capacity
                        const userWithCapacidades = await prisma.user.findUnique({
                            where: { id },
                            include: { capacidades: true }
                        });
                        
                        const hasAdminCapacity = userWithCapacidades?.capacidades?.some(cap => cap.codigo === 'ADMIN');
                        
                        if (shouldHaveAdminCapacity && !hasAdminCapacity) {
                            // Add admin capacity
                            await prisma.user.update({
                                where: { id },
                                data: {
                                    capacidades: {
                                        connect: { id: adminCapacity.id }
                                    }
                                }
                            });
                        } else if (!shouldHaveAdminCapacity && hasAdminCapacity) {
                            // Remove admin capacity (only if it's not explicitly set in capacidadesAdd)
                            if (!capacidadesAdd?.includes(adminCapacity.id)) {
                                await prisma.user.update({
                                    where: { id },
                                    data: {
                                        capacidades: {
                                            disconnect: { id: adminCapacity.id }
                                        }
                                    }
                                });
                            }
                        }
                    }
                }
            }

            // 3. Handle PontoExtraFuncionario relationships
            let parsedPontosExtrasFuncionarios = pontosExtrasFuncionarios;
            if (pontosExtrasFuncionarios && typeof pontosExtrasFuncionarios === 'string') {
                try {
                    parsedPontosExtrasFuncionarios = JSON.parse(pontosExtrasFuncionarios);
                } catch (error) {
                    console.error('Error parsing pontosExtrasFuncionarios:', error);
                    // Continue with original value if parsing fails
                }
            }

            if (parsedPontosExtrasFuncionarios && Array.isArray(parsedPontosExtrasFuncionarios) && parsedPontosExtrasFuncionarios.length > 0) {
                // First, get all existing PontoExtraFuncionario records for this user
                const existingPontoExtraRecords = await prisma.ponto_extra_funcionario.findMany({
                    where: {
                        user_id: id
                    }
                });

                // Create a map of existing records for easy lookup
                const existingPontoExtraMap = new Map();
                existingPontoExtraRecords.forEach(record => {
                    // Use ponto_extra_id as the key for uniqueness
                    existingPontoExtraMap.set(record.ponto_extra_id, record);
                });

                // Track which ponto_extra_ids are being updated
                const updatedPontoExtraIds = new Set();

                // Process each pontoExtraFuncionario entry
                for (const pontoExtraFuncionario of parsedPontosExtrasFuncionarios) {
                    const { ponto_extra_id, funcao_id } = pontoExtraFuncionario;

                    if (!ponto_extra_id || !funcao_id) {
                        continue; // Skip invalid entries
                    }

                    updatedPontoExtraIds.add(ponto_extra_id);

                    // Check if this ponto extra already exists for the user
                    if (existingPontoExtraMap.has(ponto_extra_id)) {
                        // Update existing record
                        const existingRecord = existingPontoExtraMap.get(ponto_extra_id);
                        await prisma.ponto_extra_funcionario.update({
                            where: {
                                id: existingRecord.id
                            },
                            data: {
                                funcao_id: funcao_id
                            }
                        });
                    } else {
                        // Create new record
                        await prisma.ponto_extra_funcionario.create({
                            data: {
                                user_id: id,
                                ponto_extra_id: ponto_extra_id,
                                funcao_id: funcao_id
                            }
                        });
                    }
                }

                // Delete any records that weren't in the update list
                for (const [pontoExtraId, record] of existingPontoExtraMap.entries()) {
                    if (!updatedPontoExtraIds.has(pontoExtraId)) {
                        await prisma.ponto_extra_funcionario.delete({
                            where: {
                                id: record.id
                            }
                        });
                    }
                }
            }
            // 4. Handle VendaCorporativaFuncionario relationships
            let parsedVendasCorporativasFuncionarios = vendasCorporativasFuncionarios;
            if (vendasCorporativasFuncionarios && typeof vendasCorporativasFuncionarios === 'string') {
                try {
                    parsedVendasCorporativasFuncionarios = JSON.parse(vendasCorporativasFuncionarios);
                } catch (error) {
                    console.error('Error parsing vendasCorporativasFuncionarios:', error);
                    // Continue with original value if parsing fails
                }
            }

            if (parsedVendasCorporativasFuncionarios && Array.isArray(parsedVendasCorporativasFuncionarios) && parsedVendasCorporativasFuncionarios.length > 0) {
                // First, get all existing VendaCorporativaFuncionario records for this user
                const existingVendaCorporativaRecords = await prisma.venda_corporativa_funcionario.findMany({
                    where: {
                        user_id: id
                    }
                });

                // Create a map of existing records for easy lookup
                const existingVendaCorporativaMap = new Map();
                existingVendaCorporativaRecords.forEach(record => {
                    // Use venda_corporativa_id as the key for uniqueness
                    existingVendaCorporativaMap.set(record.venda_corporativa_id, record);
                });

                // Track which venda_corporativa_ids are being updated
                const updatedVendaCorporativaIds = new Set();

                // Process each vendaCorporativaFuncionario entry
                for (const vendaCorporativaFuncionario of parsedVendasCorporativasFuncionarios) {
                    const { venda_corporativa_id, funcao_id } = vendaCorporativaFuncionario;

                    if (!venda_corporativa_id || !funcao_id) {
                        continue; // Skip invalid entries
                    }

                    updatedVendaCorporativaIds.add(venda_corporativa_id);

                    // Check if this venda corporativa already exists for the user
                    if (existingVendaCorporativaMap.has(venda_corporativa_id)) {
                        // Update existing record
                        const existingRecord = existingVendaCorporativaMap.get(venda_corporativa_id);
                        await prisma.venda_corporativa_funcionario.update({
                            where: {
                                id: existingRecord.id
                            },
                            data: {
                                funcao_id: funcao_id
                            }
                        });
                    } else {
                        // Create new record
                        await prisma.venda_corporativa_funcionario.create({
                            data: {
                                user_id: id,
                                venda_corporativa_id: venda_corporativa_id,
                                funcao_id: funcao_id
                            }
                        });
                    }
                }

                // Delete any records that weren't in the update list
                for (const [vendaCorporativaId, record] of existingVendaCorporativaMap.entries()) {
                    if (!updatedVendaCorporativaIds.has(vendaCorporativaId)) {
                        await prisma.venda_corporativa_funcionario.delete({
                            where: {
                                id: record.id
                            }
                        });
                    }
                }
            }

            return updatedUser;
        },{
            timeout: 15000
          }
        );

        const updatedUserRefetch = await prisma.user.findUnique({
            where: { id: id },
            include: objectIncludesUser
        });

        console.log('🎉 updateUser CONCLUÍDO COM SUCESSO! 🎉');
        return res.status(200).json(updatedUserRefetch);
    } catch (error) {
        next(error);
    }
};


/* export const updateUsertoDelete = async (req, res, next) => {
    const {
        fullName,
        username,
        email,
        currentPassword,
        newPassword,
        capacidadesAdd,
        capacidadesRemove,
        config,
        display_name,
        loja_padrao_id,
        colaboradores
    } = req.body;

    const ativo = req.body.ativo === 'true' || req.body.ativo === '1' || req.body.ativo === true;

    const { id } = req.body;

    try {
        let user = await prisma.user.findUnique({
            where: {
                id: id,
            },
            relationLoadStrategy: "join",
            include: objectIncludesUser,
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        let profileImg = user.profile_img;
        if (req.file) {
            // Delete old image if exists
            if (user.profile_img && !user.profile_img.includes('http')) {
                await deleteFromCloudinary(user.profile_img);
            }

            // Upload new image
            const result = await uploadToCloudinary(req.file, 'profile_images');
            profileImg = result.public_id;
        } else if (req.body.profile_img !== undefined) {
            // If profile_img is explicitly provided (or empty to remove)
            profileImg = req.body.profile_img;
        }

        // Password validation and hashing
        if ((!newPassword && currentPassword) || (!currentPassword && newPassword)) {
            return res.status(400).json({ error: "Please provide current password and new password" });
        }

        if (currentPassword && newPassword) {
            const isMatch = await bcrypt.compare(currentPassword, user.password);
            if (!isMatch) {
                return res.status(400).json({ error: "Invalid password " });
            }
            if (newPassword.length < 6) {
                return res.status(400).json({ error: "Password must be at least 6 characters long" });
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
                const existingRecords = await prisma.loja_funcionario.findMany({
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
                        await prisma.loja_funcionario.update({
                            where: {
                                id: existingRecord.id
                            },
                            data: {
                                funcao_id: funcao_id
                            }
                        });
                    } else {
                        // Create new record
                        await prisma.loja_funcionario.create({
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
                        await prisma.loja_funcionario.delete({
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
}; */

export const updateUserPassword = async (req, res, next) => {
    const { currentPassword, newPassword, id } = req.body;
    const ativo = req.body.ativo === 'true' || req.body.ativo === '1' || req.body.ativo === true;

    if (ativo === false) {
        return res.status(400).json({ error: "User is not active" });
    }

    try {
        let user = await prisma.user.findUnique({
            where: {
                id: id,
            },
            relationLoadStrategy: "join",
            include: objectIncludesUser,
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Password validation and hashing
        if ((!newPassword && currentPassword) || (!currentPassword && newPassword)) {
            return res.status(400).json({ error: "Please provide current password and new password" });
        }

        if (currentPassword && newPassword) {
            const isMatch = await bcrypt.compare(currentPassword, user.password);
            if (!isMatch) {
                return res.status(400).json({ error: "Invalid password " });
            }
            if (newPassword.length < 6) {
                return res.status(400).json({ error: "Password must be at least 6 characters long" });
            }
            const isSame = await bcrypt.compare(newPassword, user.password);
            if (isSame) {
                return res.status(400).json({ error: "New password must be different from the current password" });
            }

            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(newPassword, salt);
        }

        return updatedUser;


        return res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

export const deleteUser = async (req, res, next) => {
    try {
        const id = req.body.id;
        const currentUserId = req.user.id;
        if (id === currentUserId) {
            return res.status(404).json({ error: "You cant delete yourself" });
        }

        await prisma.user.delete({
            where: {
                id: id,
            },
        }).finally(async () => await prisma.$disconnect());
        return res.status(200).json({ message: "User deleted" });

    } catch (error) {
        next(error);
        /*  console.log("Error in deleteUser userController", error);
         return res.status(500).json({ error: "Internal Server error" + error }); */
    }
};

export const deleteCurrentUser = async (req, res, next) => {
    try {
        const currentUserId = req.user.id;
        prisma.user.delete({
            where: {
                id: currentUserId,
            },
        });
        return res.status(200).json({ message: "User deleted" });

    } catch (error) {
        next(error);
    }
};

export const getCurrentUser = async (req, res, next) => {
    if (req.user?.id) {
        try {
            const user = await prisma.user.findUnique({
                where: {
                    id: req.user.id,
                },
                relationLoadStrategy: "join",
                include: objectIncludesUser,
                omit: {
                    password: true,
                }
            }).finally(async () => await prisma.$disconnect());

            if (!user) {
                const error = new Error('User not found');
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
    if (req.user?.id) {
        try {
            const user = await prisma.user.findUnique({
                where: {
                    id: req.user.id,
                },
                relationLoadStrategy: "join",
                include: {
                    capacidades: true,
                    colaboradores: {
                        include: {
                            funcao: true,
                        }
                    }
                },
                omit: {
                    password: true,
                }
            }).finally(async () => await prisma.$disconnect());

            if (!user) {
                const error = new Error('User not found');
                next(error);
                //return res.status(404).json({ error: "User not found" });
            }

            if (user.capacidades.some(capacidade => capacidade.codigo === 'ADMIN')) {
                return res.status(200).json({ isAdmin: true, user: user });
            } else {
                if (user.colaboradores.some(colaborador => colaborador.funcao.codigo === 'ADMIN')) {
                    return res.status(200).json({ isAdmin: true, user: user });
                } else {
                    return res.status(200).json({ isAdmin: false, user: user });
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
            orderBy: [{
                username: "asc",
            }],
            relationLoadStrategy: "join",
            include: objectIncludesUser,
            omit: {
                password: true,
            }
        }).finally(async () => await prisma.$disconnect());

        if (users.length === 0) {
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
            orderBy: [{
                username: "asc",
            }],
            relationLoadStrategy: "join",
            include: objectIncludesUser,
            omit: {
                password: true,
            }
        }).finally(async () => await prisma.$disconnect());

        if (users.length === 0) {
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
            orderBy: [{
                username: "asc",
            }],
            relationLoadStrategy: "join",
            include:
            {
                capacidades: true,
                colaboradores: {
                    include: {
                        funcao: true,
                        loja: true,
                    }
                }
            },
            omit: {
                password: true,
                microsoft_id: true,
                google_id: true,
                config: true,
                registrado: true,
                created_at: true,
                updated_at: true,
            }

        }).finally(async () => await prisma.$disconnect());

        if (users.length === 0) {
            return res.status(200).json(['Nenhum usuario']);
        }
        return res.status(200).json(users);

    } catch (error) {
        next(error);
    }
};

// Add this new function to get profile image URL
export const getProfileImageUrl = async (req, res, next) => {
    try {
        const { publicId } = req.body;

        if (!publicId) {
            return res.status(400).json({ error: "Public ID is required" });
        }

        // Generate a signed URL with Cloudinary
        const url = cloudinary.url(publicId, {
            secure: true,
            resource_type: 'image'
        });

        return res.status(200).json({ url });
    } catch (error) {
        next(error);
    }
};

// Add this function to upload profile image
export const uploadProfileImage = async (req, res, next) => {
    try {
        const { id } = req.body;
        const file = req.file;

        if (!id) {
            return res.status(400).json({ error: "User ID is required" });
        }

        if (!file) {
            return res.status(400).json({ error: "Profile image file is required" });
        }

        // Find the user
        const user = await prisma.user.findUnique({
            where: { id }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Delete old image if exists
        if (user.profile_img && !user.profile_img.includes('http')) {
            await deleteFromCloudinary(user.profile_img);
        }

        // Upload new image
        const result = await uploadToCloudinary(file, 'profile_images');

        // Delete temp file
        fs.unlinkSync(file.path);

        // Update user with new image public ID
        await prisma.user.update({
            where: { id },
            data: { profile_img: result.public_id }
        });

        return res.status(200).json({
            message: "Profile image updated successfully",
            profile_img: result.public_id,
            url: result.url
        });
    } catch (error) {
        // If there's a file, clean it up
        if (req.file && req.file.path && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        next(error);
    }
};

// Add this function to delete profile image
export const deleteProfileImage = async (req, res, next) => {
    try {
        const { id } = req.body;

        if (!id) {
            return res.status(400).json({ error: "User ID is required" });
        }

        // Find the user
        const user = await prisma.user.findUnique({
            where: { id }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Delete image if exists
        if (user.profile_img && !user.profile_img.includes('http')) {
            await deleteFromCloudinary(user.profile_img);
        }

        // Update user to remove image reference
        await prisma.user.update({
            where: { id },
            data: { profile_img: '' }
        });

        return res.status(200).json({
            message: "Profile image deleted successfully"
        });
    } catch (error) {
        next(error);
    }
};

// Helper functions for Cloudinary operations
export const uploadToCloudinary = async (file, folder = 'profile_images') => {
    try {
        const result = await cloudinary.uploader.upload(file.path, {
            folder: folder,
            resource_type: 'image'
        });
        return result;
    } catch (error) {
        console.error('Error uploading to Cloudinary:', error);
        throw new Error('Failed to upload file to Cloudinary');
    }
};

export const deleteFromCloudinary = async (publicId) => {
    try {
        const result = await cloudinary.uploader.destroy(publicId);
        return result;
    } catch (error) {
        console.error('Error deleting from Cloudinary:', error);
        throw new Error('Failed to delete file from Cloudinary');
    }
};

// Configure multer for temporary storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const tempDir = path.join(process.cwd(), 'temp');
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
        }
        cb(null, tempDir);
    },
    filename: function (req, file, cb) {
        const uniqueFilename = `${uuidv4()}${path.extname(file.originalname)}`;
        cb(null, uniqueFilename);
    }
});

export const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        // Accept only images
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});
