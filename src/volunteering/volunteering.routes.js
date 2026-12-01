import { Router } from "express";
import { UpdateV, addType, deleteV, listarVolunteering, registerV, test, messages, getVolunteeringTypes, updateStatus, assignVolunteering, findVolunteer, listarVolunteeringDisponiblesEnCurso, getParticipatingVolunteers, backOutVolunteering, getVolunteeringsforOrg, verifyIfIsOn } from './volunteering.controller.js'
import { validateJwt } from "../middlewares/validate-jwt.js";
import { upload } from '../utils/multerConfig.js';

const api = Router();

api.get('/test', test);
api.post('/registerV',[validateJwt, upload.single('img')], registerV)
api.delete('/deleteV/:id', [validateJwt], deleteV)
api.get('/listarVolunteering', [validateJwt], listarVolunteering)
api.put('/UpdateV/:id', [validateJwt], UpdateV)
api.put('/add/Type', [validateJwt], addType)
api.get('/messages/:chatRoom', messages)
api.get('/getTypesOfVolunteering', [validateJwt], getVolunteeringTypes)
api.get('/actualizate/status', updateStatus)
api.put('/assignVolunteering', [validateJwt], assignVolunteering)
api.put('/backOut', [validateJwt], backOutVolunteering)
api.post('/listarVolunteeringDisponiblesEnCurso', listarVolunteeringDisponiblesEnCurso)
api.get('/getVolunteering/:id', findVolunteer)
api.get('/get/volunterings/participating', [validateJwt], getParticipatingVolunteers)
api.get('/get/volunterings/orgs', getVolunteeringsforOrg)
api.post('/verifyIfIsOn', [validateJwt], verifyIfIsOn)


export default api