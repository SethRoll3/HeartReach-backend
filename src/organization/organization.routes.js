import { Router } from "express";
import { test, orgRequest, orgConfirm, orgRemove, orgReject, orgUpdate, searchOrg, allOrg, searchOrganizations, allPendingOrg } from './organization.controller.js'
import {validateJwt} from "../middlewares/validate-jwt.js"
import { isAdmin } from '../utils/validator.js'
import { upload } from '../utils/multerConfig.js';

const api = Router();

api.get('/test', test);
api.post('/request' ,[validateJwt, upload.single('img')], orgRequest);
api.put('/confirm', [validateJwt, isAdmin], orgConfirm)
api.put('/deny', [validateJwt, isAdmin], orgReject)
api.put('/remove', [validateJwt, isAdmin], orgRemove)
api.put('/update/:id', [validateJwt], orgUpdate)
api.post('/search', searchOrg)
api.get('/get', allOrg)
api.get('/get/pending', [validateJwt, isAdmin], allPendingOrg)
api.get('/search/organizations', searchOrganizations);


export default api