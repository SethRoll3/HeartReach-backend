import Volunteering from "./volunteering.model.js"
import { checkUpdateV } from "../utils/validator.js"
import User from "../User/user.model.js";
import mongoose from 'mongoose';
import TypeOfVolunteering from './typeOfVolunteering.model.js';
import { Message } from "../chat/message.model.js";
import fs from 'fs';
import moment from 'moment-timezone';

//testeo
export const test = (req, res) => {
    console.log('test is running')
    return res.send({ message: 'Test is running' })
}

// Register
export const registerV = async (req, res) => {
    try {
        const data = req.body;
        console.log('Data received:', data.location);

        if (data.error) {
            return res.status(400).send({ message: data.error });
        }

        // Buscar el tipo de voluntariado
        let typeOfVolunteering = await TypeOfVolunteering.findOne({ name: data.typeOfVolunteering });
        console.log('TypeOfVolunteering found:', typeOfVolunteering);

        // Si no existe, crear uno nuevo
        if (!typeOfVolunteering) {
            typeOfVolunteering = new TypeOfVolunteering({ name: data.typeOfVolunteering });
            await typeOfVolunteering.save();
            console.log('TypeOfVolunteering created:', typeOfVolunteering);
        }

        const existingVolunteering = await Volunteering.findOne({ title: data.title });
        if (existingVolunteering) {
            console.log('Volunteering already exists:', existingVolunteering);
            return res.status(400).send({ message: 'El voluntariado ya existe' });
        }

        if (req.file) {
            const imageData = fs.readFileSync(req.file.path);
            const base64Image = Buffer.from(imageData).toString('base64');
            const imageUrl = `data:${req.file.mimetype};base64,${base64Image}`;
            data.imageVol = imageUrl;

            fs.unlinkSync(req.file.path);
            console.log('Image processed and deleted from temp storage');
        }

        const allvolunters = await Volunteering.find({ organization: data.organization });
        if (!allvolunters) {
            console.log('No organization found for:', data.organization);
            return res.status(400).send({ message: 'No se ha encontrado ninguna organización' });
        }

        const date = new Date(data.date);
        const ahora = new Date(moment().tz('America/Guatemala').format('MM-DD-YYYY'))
        /* ahora.setDate(ahora.getDate() + 7);*/
        const volLength = allvolunters.length;

        if (volLength > 2) {
            console.log('Organization has more than 3 volunteerings:', volLength);
            return res.status(400).send({ message: 'Esta organización ya tiene 3 voluntariados' });
        }
        if (date <= ahora) {
            console.log('Date is too soon or has passed:', date, ahora);
            return res.status(400).send({ message: 'La fecha es muy próxima o ya ha pasado' });
        }

        const [horaInicioHoras, horaInicioMinutos] = data.timeStart.split(':').map(Number);
        const [horaFinHoras, horaFinMinutos] = data.timeEnd.split(':').map(Number);

        const minutosInicio = horaInicioHoras * 60 + horaInicioMinutos;
        const minutosFin = horaFinHoras * 60 + horaFinMinutos;

        if (minutosFin < minutosInicio) {
            return res.status(400).send({ message: 'No se puede finalizar un evento si no a terminado' });
        }
        // Asignar el tipo de voluntariado encontrado o creado
        data.typeOfVolunteering = typeOfVolunteering._id;

        let volunteering = new Volunteering(data);
        await volunteering.save();
        console.log('Volunteering registered:', volunteering);
        return res.send({ message: '¡El voluntariado se ha registrado con éxito!' });
    } catch (err) {
        console.error('Error while registering volunteering:', err);
        return res.status(500).send({ message: 'Error al registrar el voluntariado', err });
    }
};

// Asignarse a un voluntariado
export const assignVolunteering = async (req, res) => {
    try {
        const { volunteering: volunteeringId } = req.body;
        const uid = req.user._id;

        // Buscar el voluntariado por su ID
        const volunteering = await Volunteering.findById(volunteeringId);
        if (!volunteering) {
            console.log('No volunteering found for:', volunteeringId);
            return res.status(400).send({ message: 'No se ha encontrado ningún voluntariado' });
        }

        // Log del voluntariado encontrado para verificar los datos
        //console.log('Volunteering found:', volunteering);

        // Verificar si el usuario ya está asignado a ese voluntariado específico
        const userAlreadyAssigned = volunteering.volunteers.includes(uid);
        if (userAlreadyAssigned) {
            console.log('User already assigned to volunteering:', uid, volunteering._id);
            return res.status(400).send({ message: 'Ya estas asignado a este voluntariado' });
        }

        // Verificar si se ha alcanzado la cuota máxima de voluntarios
        if (volunteering.volunteers.length >= volunteering.quota) {
            console.log('Volunteer quota reached for volunteering:', volunteering._id);
            return res.status(400).send({ message: 'Se ha alcanzado la cuota máxima de voluntarios' });
        }

        // Añadir al usuario a la lista de voluntarios del voluntariado
        volunteering.volunteers.push(uid);
        await volunteering.save();

        console.log('User assigned to volunteering:', uid, volunteering._id);
        return res.send({ message: '¡El usuario se ha asignado al voluntariado con éxito!' });

    } catch (error) {
        console.error('Error asignando voluntariado:', error);
        return res.status(500).send({ message: 'Error al asignarse al voluntariado', error });
    }
}

export const backOutVolunteering = async (req, res) => {
    try {
        const { volunteering } = req.body;
        const uid = req.user._id;

        const volunter = await Volunteering.findById(volunteering);
        if (!volunter) {
            console.log('No volunteering found for:', volunteering);
            return res.status(400).send({ message: 'No se ha encontrado ningún voluntariado' });
        }

        if (!volunter.volunteers.includes(uid)) {
            console.log('User not assigned to volunteering:', uid, volunteering._id);
            return res.status(400).send({ message: 'Este usuario no esta asignado a este voluntariado' });
        }

        await Volunteering.findByIdAndUpdate(volunteering, { $pull: { volunteers: uid } });
        return res.send({ message: 'Se ha retirado del voluntariado con exito' })

    } catch (error) {
        console.error('Error asignando voluntariado:', error);
        return res.status(500).send({ message: 'Error al retirarse al voluntariado', error });
    }
}

export const verifyIfIsOn = async (req, res)=>{
    try {
        const { volunteering } = req.body;
        const uid = req.user._id;
        const volunter = await Volunteering.findById(volunteering);
        if (!volunter) {
            console.log('No volunteering found for:', volunteering);
            return res.status(400).send({ message: 'No se ha encontrado ningún voluntariado'})
            }
            if (!volunter.volunteers.includes(uid)) {
                return res.send(false)
                }
                return res.send(true)

    } catch (error) {
        console.error('Error obteniendo la asignacion al voluntariado:', error);
        return res.status(500).send({ message: 'Error obteniendo la asignacion al voluntariado', error });
    }
}


//Crear tipos de voluntariados por defecto
export const createDefaultTypes = async () => {
    const defaultTypes = [
        'EDUCACIÓN',
        'SALUD',
        'MEDIO AMBIENTE',
        'DEPORTES',
        'CULTURA',
        'ASISTENCIA SOCIAL'
    ];

    for (const typeName of defaultTypes) {
        const existingType = await TypeOfVolunteering.findOne({ name: typeName });
        if (!existingType) {
            const newType = new TypeOfVolunteering({ name: typeName });
            await newType.save();
        }
    }
}

//Obtener tipos de voluntariados
export const getVolunteeringTypes = async (req, res) => {
    try {
        const types = await TypeOfVolunteering.find();
        res.json(types);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching volunteering types', error });
    }
};

export const addType = async (req, res) => {
    try {
        let { added } = req.body;

        if (!added) {
            return res.status(400).json({ message: 'A parameter is required' });
        }

        const name = added.toUpperCase().trim();

        // Los tipos son documentos (TypeOfVolunteering), no un enum del schema
        const existing = await TypeOfVolunteering.findOne({ name });
        if (existing) {
            return res.status(400).json({ message: 'El tipo de voluntariado ya existe' });
        }

        const newType = new TypeOfVolunteering({ name });
        await newType.save();

        return res.status(200).json({ message: `Tipo de voluntariado ${name} agregado`, type: newType });
    } catch (err) {
        console.error(err)
        return res.status(500).send({ message: 'Error updating the Volunteering', err: err })
    }
}

//Eliminar
export const deleteV = async (req, res) => {
    try {
        let { id } = req.params;
        if (!id) {
            return res.status(400).send({ message: 'ID is required' });
        }
        let deletedVolunteering = await Volunteering.findOneAndDelete({ _id: id });
        if (!deletedVolunteering) return res.status(404).send({ message: 'Volunteering no encontrada y no eliminada' });
        return res.send({ message: `Volunteering con nombre  ${deletedVolunteering.title} eliminado exitosamente` });
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Error al eliminar a Volunteering' });
    }
}

//Listar
export const listarVolunteering = async (req, res) => {
    try {
        let data = await Volunteering.find().select('-__v')
        return res.send({ data });
    } catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'The information cannot be obtained.' });
    }
}

//Update
export const UpdateV = async (req, res) => {
    try {
        let { id } = req.params
        let data = req.body
        let update = checkUpdateV(data, id)
        if (!update) return res.status(400).send({ message: `Datos inválidos para actualizar el voluntariado` })
        let updateVolunteering = await Volunteering.findOneAndUpdate(
            { _id: id },
            data,
            { new: true }
        )

        if (data.date) {
            let cleanVolunters = await Volunteering.findById(id)
            cleanVolunters.volunteers = []
            await cleanVolunters.save();
        }
        if (!updateVolunteering) return res.status(404).send({ message: `Volunteering c no encontrado` })
        return res.send({ message: `Volunteering actualizado exitoso` })
    } catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'Error al actualizar Volunteering', error: error.message })
    }
}

//Obtener mensajes antiguos
export const messages = async (req, res) => {
    try {
        const { chatRoom } = req.params
        const messages = await Message.find({ chatRoom }).sort({ timestamp: 1 })
        return res.send(messages)
    } catch (err) {
        console.error(err)
        res.status(500).json({ message: 'Error al obtener los mensajes' })
    }
}

//actualizar estado

// Calcula el estado que corresponde a un voluntariado según la fecha/hora actual (Guatemala)
const computeEstado = (vol, today, nowMinutes) => {
    const activityDay = moment.tz(vol.date, 'America/Guatemala').format('YYYY-MM-DD');
    if (activityDay > today) return 'Disponible';
    if (activityDay < today) return 'Terminado';

    // Mismo día: comparar horas (formato HH:mm)
    const toMinutes = (t) => {
        const [h, m] = String(t).split(':').map(Number);
        return (h || 0) * 60 + (m || 0);
    };
    const start = toMinutes(vol.timeStart);
    const end = toMinutes(vol.timeEnd);
    if (nowMinutes < start) return 'Disponible';
    if (nowMinutes > end) return 'Terminado';
    return 'En Curso';
};

export const updateStatus = async (req, res) => {
    try {
        const nowGT = moment().tz('America/Guatemala');
        const today = nowGT.format('YYYY-MM-DD');
        const nowMinutes = nowGT.hours() * 60 + nowGT.minutes();

        const actividades = await Volunteering.find()
            .select('date timeStart timeEnd estado title volunteers');

        const volBulk = [];          // actualizaciones de estado
        const recienTerminados = []; // voluntariados que pasan a 'Terminado' ahora

        for (const act of actividades) {
            const target = computeEstado(act, today, nowMinutes);
            if (act.estado !== target) {
                volBulk.push({ updateOne: { filter: { _id: act._id }, update: { estado: target } } });
                if (target === 'Terminado') recienTerminados.push(act);
            }
        }

        // Registrar en el historial de cada participante los voluntariados recién terminados.
        // $addToSet evita duplicados sin necesidad de leer cada usuario (sin N+1 queries).
        const userBulk = [];
        for (const act of recienTerminados) {
            for (const participant of act.volunteers) {
                userBulk.push({
                    updateOne: {
                        filter: { _id: participant },
                        update: { $addToSet: { volusTerminados: act._id } }
                    }
                });
            }
        }

        if (volBulk.length) await Volunteering.bulkWrite(volBulk);
        if (userBulk.length) await User.bulkWrite(userBulk);

        const resumen = {
            message: 'Actualización completada',
            estadosActualizados: volBulk.length,
            terminados: recienTerminados.length
        };
        console.log(resumen);
        if (res && typeof res.send === 'function') return res.send(resumen);
    } catch (err) {
        console.error(err);
        if (res && typeof res.status === 'function') {
            return res.status(500).send({ message: 'Error al actualizar el estado de los voluntariados' });
        }
    }
};

export const findVolunteer = async (req, res) => {
    try {
        let { id } = req.params;
        console.log(id);
        let volunteer = await Volunteering.findById(id);
        return res.send({ volunteer });
    } catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'Error al obtener los datos del voluntariado' });
    }
}

// Listar voluntariados disponibles y en curso
export const listarVolunteeringDisponiblesEnCurso = async (req, res) => {
    const { organizationId } = req.body;
    if (!organizationId) {
        return res.status(400).json({ message: 'organizationId is required' });
    }
    try {
        const orgId = new mongoose.Types.ObjectId(organizationId);

        let data = await Volunteering.find({
            organization: orgId,
            estado: { $in: ['Disponible', 'En Curso'] }
        }).select('-__v').select('-_id');

        return res.status(200).send({ data });
    } catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'No se pudo obtener la información.' });
    }
}

export const getVolunteeringsforOrg = async (req, res) => {

    try {
        const { organizationId } = req.body;

        if (!organizationId) {
            return res.status(400).json({ message: 'organizationId is required' });
        }

        let data = await Volunteering.find({organization: organizationId})
        return res.send({message: `los voluntariados de esta organizacion son: ${data}`})
    } catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'No se pudo obtener la información.' });
    }
}

export const getParticipatingVolunteers = async (req, res) => {
    try {
        const userId = req.user._id;
        const volunteers = await Volunteering.find({ volunteers: userId }).select('title')
        console.log(volunteers)
        res.status(200).json({ message: 'El usuario esta participando actualmente en los actuales y futuros voluntariados: ', volunteers });
    } catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'The information cannot be obtained.' });
    }
}
