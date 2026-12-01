'use strict'

import { Schema, model } from "mongoose"

const organizationSchema = Schema({
    name: {
        type: String,
        required: [true, 'Name is required.'],
        unique: [true, 'This organization already exists']
    },
    description: {
        type: String,
        required: [true, 'Email is required.']
    },
    address: {
        type: String,
        required: [true, 'Address is required.']
    },
    phone: {
        type: String,
        minLength: [8, 'The phone number must be 8 digits long.'],
        maxLength: [8, 'The phone number must be 8 digits long.'],
        required: [true, 'Phone is required.']
    },
    email: {
        type: String,
        required: false
    },
    rating: {
        type: Number,
        min: 0,
        max: 5,
        default: 0
    },
    images: {
        type: [String],
        required: false
    },
    role: {
        type: String,
        uppercase: true,
        enum: ['ACEPTADO', 'EN ESPERA', 'DENEGADO'],
        default: 'EN ESPERA',
        required: [true, 'Role is required.']
    },
    owner: {
        type: Schema.Types.ObjectId,
        ref: 'user',
        required: [true, 'Owner is required.']
    }
})

export default model('organization', organizationSchema);