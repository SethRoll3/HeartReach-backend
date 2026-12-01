import {initServer} from "./config/app.js"
import {connect} from "./config/mongo.js"
import { createDefaultTypes, updateStatus } from "./src/volunteering/volunteering.controller.js"

connect().then(() => {
    initServer()
    updateStatus()
    createDefaultTypes().then(() => {
        console.log('Tipos de voluntariado por defecto creados');
    }).catch(err => {
        console.error('Error al crear los tipos de voluntariado por defecto', err);
    });
    setInterval(updateStatus, 60000);
}).catch(err => {
    console.error('Error connecting to database:', err);
});