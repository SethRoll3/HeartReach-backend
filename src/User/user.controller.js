'use strict'
import User from './user.model.js';
import Volunteers from '../volunteering/volunteering.model.js';
import { checkEncrypt, checkUpdate, encrypt } from '../utils/validator.js';
import { generateJwt } from '../utils/jwt.js';
import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { PrivateMessage } from '../chat/privateMessage.model.js';
import { UserMessage } from '../chat/userMessage.model.js'


export const test = (req, res) => {
    console.log('User test is runing.')
    return res.send({ message: 'User test is running...' })
}

export const register = async (req, res) => {
    try {
        let data = req.body;

        //encriptar la contrasenia y el telefono
        data.password = await encrypt(data.password);

        //ingresamos el rol cliente por defecto
        data.role = 'USER';
        let user = new User(data)
        await user.save()
        const { password, ...safeUser } = user.toObject();
        return res.send({ message: `User register successfull!`, user: safeUser });
    } catch (err) {
        console.error(err)
        return res.status(500).send({ message: `Error registering user`, err })
    }
}

export const registerForAdmin = async (req, res) => {
    try {
        let data = req.body;
       
        //encriptar la contrasenia y el telefono
        data.password = await encrypt(data.password);

        //ingresamos el rol cliente por defecto
        data.role = 'ADMIN';
        let user = new User(data)
        await user.save()
        const { password, ...safeUser } = user.toObject();
        return res.send({ message: `Admin register successfull!`, user: safeUser });
    } catch (err) {
        console.error(err)
        return res.status(500).send({ message: `Error registering Admin`, err })
    }
}


export const login = async (req, res) => {
    try {
        let { username, email, password } = req.body;
        // The frontend sends either { username } or { email } depending on input
        const identifier = username || email;
        if (!identifier || !password) return res.status(400).send({ message: `Username/email and password are required.` });
        let user = await User.findOne({ $or: [{ username: identifier }, { email: identifier }] });
        if (!user) return res.status(404).send({ message: `Invalid credentials.` })

        //validamos que el usuario este activo
        if (user.status == false) return res.status(403).send({ message: `You don't have access | Please contact technical support.` });

        if (await checkEncrypt(password, user.password)) {
            let loggedUser = {
                uid: user._id,
                username: user.username,
                name: user.name,
                role: user.role
            }

            //generar el token y enviarlo como respuesta.
            let token = await generateJwt(loggedUser);
            return res.send({
                message: `WELCOME ${user.username}`,
                loggedUser,
                token
            })
        }
        //si no coincide la contrasenia
        return res.status(400).send({ message: `Invalid credentials` });
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: `Error to login`, err });
    }

}

export const updateProfile = async (req, res) => {
    try {
        // validateJwt ya validó el token y cargó el usuario en req.user
        const uid = req.user._id;

        // Whitelist de campos editables: nunca permitir role, password, dpi,
        // status, volusTerminados ni _id por mass-assignment.
        const allowedFields = ['name', 'surname', 'username', 'email', 'phone', 'habilities'];
        const data = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) data[field] = req.body[field];
        }

        // Verificar si se ha enviado una nueva imagen
        if (req.files && req.files.length > 0) {
            const newImage = req.files[0].path;

            // Buscar el usuario actual para obtener la ruta de la imagen anterior
            let currentUser = await User.findById(uid);

            // Si el usuario tiene una imagen anterior, borrarla
            if (currentUser.imageProfile && currentUser.imageProfile.length > 0) {
                const oldImagePath = path.resolve(currentUser.imageProfile[0]); // Acceder al primer elemento del array
                fs.unlink(oldImagePath, (err) => {
                    if (err) console.error(`No se pudo eliminar la imagen anterior: ${err}`);
                });
            }

            // Asignar la nueva ruta de la imagen al campo imageProfile
            data.imageProfile = [newImage]; // Almacenar la nueva imagen en un array
        }

        // Actualizar el perfil del usuario
        let user = await User.findOneAndUpdate(
            { _id: uid },
            data,
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).send({ message: 'User not found' });
        }

        return res.send({ message: 'Perfil modificado exitosamente', user });
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Error al modificar el perfil del usuario' });
    }
};

export const getUser = async (req, res) => {
    try {
        // validateJwt ya validó el token; reutilizamos el usuario cargado
        const user = req.user;

        // Comprobar si el usuario existe
        if (!user) {
            return res.status(404).send({ message: 'Usuario no encontrado.' });
        }

        // Construir la URL de la imagen de perfil del usuario (si la hay)
        const profileImageUrl = user.imageProfile && user.imageProfile.length > 0 ? `${req.protocol}://${req.get('host')}/${user.imageProfile[0]}` : null;

        // Enviar la respuesta con el usuario y la URL de su imagen de perfil
        res.status(200).json({
            _id: user._id,
            name: user.name,
            surname: user.surname,
            username: user.username,
            email: user.email,
            phone: user.phone,
            imageProfile: profileImageUrl,
            role: user.role,
            dpi: user.dpi,
            habilities: user.habilities
        });
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Error al obtener el usuario', err });
    }
};

export const get = async (req, res) => {
    try {
        let users = await User.find({ role: 'USER' }).select('-password');
        return res.send({ users })
    } catch (err) {
        console.error(err)
        return res.status(500).send({ message: `Error to get user`, err })
    }
}

export const getAdmins = async (req, res) => {
    try {
        let users = await User.find({ role: 'ADMIN' }).select('-password');
        return res.send({ users })
    } catch (err) {
        console.error(err)
        return res.status(500).send({ message: `Error to get user`, err })
    }
}

export const getAdminAsociation = async (req, res) => {
    try {
        let users = await User.find({ role: 'ADMIN-ASOCIATION' }).select('-password');
        return res.send({ users })
    } catch (err) {
        console.error(err)
        return res.status(500).send({ message: `Error to get user`, err })
    }
}

// Obtener mensajes privados antiguos entre usuario y organización
export const getPrivateMessages = async (req, res) => {
    try {
        const { user, organization } = req.body;
        const data = req.body;
        let messages = await PrivateMessage.find({
            user,
            organization
        }).sort({ timestamp: 1 }).populate({
            path: 'user organization',
            select: 'username name imageProfile'
        });

        // Si no hay mensajes encontrados, crear uno nuevo
        if (!messages.length) {
            const newMessage = new PrivateMessage({
                messages: [data.message],
                user: data.user, // ID del usuario
                organization: data.organization // ID de la organización
            });
            await newMessage.save();
            return res.send({ message: 'guardado', newMessage });
        }

        // Formatear los mensajes encontrados
        const formattedMessages = messages.map(message => message.messages).flat();
        res.send(formattedMessages);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error al obtener los mensajes privados' });
    }
};


export const getUserMessages = async (req, res) => {
    try {
        const { sender, receiver } = req.body;

        const senderId = new mongoose.Types.ObjectId(sender);
        const receiverId = new mongoose.Types.ObjectId(receiver);

        const messages = await UserMessage.find({
            $or: [
                { sender: senderId, receiver: receiverId },
                { sender: receiverId, receiver: senderId }
            ]
        }).sort({ 'messages.timestamp': 1 });

        // Flatten all messages and mark who sent them
        const allMessages = [];
        messages.forEach(doc => {
            doc.messages.forEach(msg => {
                allMessages.push({
                    _id: msg._id,
                    message: msg.message,
                    timestamp: msg.timestamp,
                    senderId: doc.sender.toString(),
                    isSelf: doc.sender.toString() === senderId.toString()
                });
            });
        });

        // Sort by timestamp
        allMessages.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        res.send(allMessages);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error al obtener los mensajes' });
    }
};




// Enviar mensaje privado entre usuario y organización
export const sendPrivateMessage = async (req, res) => {
    try {
        const { user, organization, username, message } = req.body;
        let privateMessage = await PrivateMessage.findOne({ user, organization });

        if (!privateMessage) {
            privateMessage = new PrivateMessage({ user, organization, messages: [] });
        }

        privateMessage.messages.push({ username, message });
        await privateMessage.save();

        res.status(200).json(privateMessage);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error al enviar el mensaje privado' });
    }
};

// Enviar mensaje privado entre dos usuarios
export const sendUserMessage = async (req, res) => {
    try {
        const { sender, receiver, message } = req.body;
        
        // Look for existing conversation in either direction
        let userMessage = await UserMessage.findOne({
            $or: [
                { sender: sender, receiver: receiver },
                { sender: receiver, receiver: sender }
            ]
        });

        if (!userMessage) {
            userMessage = new UserMessage({ sender, receiver, messages: [] });
        }

        userMessage.messages.push({ message, timestamp: new Date() });
        await userMessage.save();

        res.status(200).json(userMessage);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error al enviar el mensaje' });
    }
};


//Guardar mensajes

export const searchUsers = async (req, res) => {
    const { query } = req.query;
    try {
        const users = await User.find({ name: { $regex: query, $options: 'i' } }).select('-password');
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error buscando usuarios' });
    }
};

// Función para obtener contactos de un usuario
export const getUserContacts = async (req, res) => {
    try {
        const userId = req.user._id;

        // Obtener contactos de mensajes entre usuarios
        const userContacts = await UserMessage.aggregate([
            { 
                $match: { $or: [{ sender: userId }, { receiver: userId }] } 
            },
            {
                $group: {
                    _id: null,
                    contacts: { 
                        $addToSet: { 
                            $cond: [
                                { $ne: ["$sender", userId] }, 
                                "$sender", 
                                "$receiver"
                            ] 
                        }
                    }
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "contacts",
                    foreignField: "_id",
                    as: "userContacts"
                }
            }
        ]);

        // Obtener contactos de organizaciones
        const orgContacts = await PrivateMessage.aggregate([
            { 
                $match: { user: userId } 
            },
            {
                $group: {
                    _id: "$organization",
                }
            },
            {
                $lookup: {
                    from: "organizations",
                    localField: "_id",
                    foreignField: "_id",
                    as: "orgData"
                }
            },
            {
                $unwind: { path: "$orgData", preserveNullAndEmptyArrays: true }
            },
            {
                $project: {
                    _id: "$orgData._id",
                    name: "$orgData.name",
                    imageProfile: "$orgData.imageProfile"
                }
            }
        ]);

        const users = (userContacts.length > 0 ? userContacts[0].userContacts : [])
            .filter(u => u._id.toString() !== userId.toString())
            .map(({ password, __v, ...rest }) => rest);

        const contacts = {
            users,
            organizations: orgContacts.filter(o => o.name)
        };

        res.status(200).json(contacts);
    } catch (error) {
        console.error('Error al obtener contactos:', error);
        res.status(200).json({ users: [], organizations: [] });
    }
};

export const getParticipatedVolunteers = async (req, res) =>{
    try {
        const userId = req.user._id;
        const history = await User.findById(userId).select('volusTerminados')
        console.log(history)
        res.status(200).json({ message: 'El usuario esta participando actualmente en los actuales y futuros voluntariados: ', history });
    }catch (error) {
        console.error('Error al obtener voluntariados:', error);
        res.status(500).json({ message: 'Error al obtener voluntariados', error });
    }
}