'use strict'

import User from '../User/user.model.js'
import { encrypt } from './validator.js'

export const createDefaultAdmin = async () => {
    try {
        const adminExists = await User.findOne({ role: 'ADMIN' })
        if (adminExists) {
            console.log('Admin user already exists. Skipping creation.')
            return
        }

        const hashedPassword = await encrypt('admin123')
        const adminUser = new User({
            name: 'Admin',
            surname: 'HeartReach',
            dpi: 1234567890123,
            username: 'admin',
            password: hashedPassword,
            email: 'admin@heartreach.com',
            phone: '12345678',
            role: 'ADMIN',
            habilities: 'System administrator'
        })

        await adminUser.save()
        console.log('Default admin user created successfully.')
        console.log('Credentials: username: admin | password: admin123')
    } catch (err) {
        console.error('Error creating default admin:', err.message)
    }
}
