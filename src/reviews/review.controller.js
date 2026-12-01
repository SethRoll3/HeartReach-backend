import reviewORG from './review.model.js';
import Organization from '../organization/organization.model.js';
import mongoose from 'mongoose';

export const newRevew = async (req, res) => {
    try {
        let data = req.body;

        // validateJwt ya validó el token y cargó el usuario
        const uid = req.user._id;
        data.userR = uid;

        const organization = await Organization.findById(data.organizationR);
        if (!organization) {
            return res.status(404).send({ message: 'Organization not found.' });
        }

        const findUserReview = await reviewORG.findOne({ userR: uid, organizationR: data.organizationR });
        if (findUserReview) {
            return res.status(400).send({ message: 'You have already reviewed this organization.' });
        }

        // Guardar la nueva review
        const review = new reviewORG(data);
        await review.save();

        // Recalcular el promedio real de TODAS las reviews de la organización
        const stats = await reviewORG.aggregate([
            { $match: { organizationR: organization._id } },
            { $group: { _id: '$organizationR', avg: { $avg: '$rating' } } }
        ]);
        organization.rating = stats.length ? Math.round(stats[0].avg * 10) / 10 : data.rating;
        await organization.save();

        return res.send({ message: 'Se ha agregado la review', rating: organization.rating });
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Internal server error.' });
    }
};


export const getAllReviews = async (req, res) => {
    try {
        const reviews = await reviewORG.aggregate([
            {
                $lookup: {
                    from: 'users',
                    localField: 'userR',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            {
                $lookup: {
                    from: 'organizations', 
                    localField: 'organizationR',
                    foreignField: '_id',
                    as: 'organization'
                }
            },
            {
                $unwind: '$user'
            },
            {
                $unwind: '$organization'
            },
            {
                $project: {
                    _id: 1,
                    review: 1,
                    rating: 1,
                    created: 1,
                    userR: 1,
                    organizationR: 1,
                    username: '$user.username',
                    organizationName: '$organization.name' 
                }
            }
        ]);

        return res.send(reviews);
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Internal server error.' });
    }
};


export const getOrganizationReviews = async (req, res) => {
    const { orgId } = req.body; // Obtener el ID de la organización desde el cuerpo de la solicitud

    try {
        console.log(`Buscando reviews para la organización con ID: ${orgId}`);

        const reviews = await reviewORG.aggregate([
            {
                $match: { organizationR: new mongoose.Types.ObjectId(orgId) } 
            },
            {
                $lookup: {
                    from: 'users',
                    localField: 'userR',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            {
                $unwind: '$user'
            },
            {
                $project: {
                    _id: 1,
                    review: 1,
                    rating: 1,
                    created: 1,
                    userR: 1,
                    username: '$user.username'
                }
            }
        ]);

        console.log(`Reviews encontradas:`, reviews);

        return res.send(reviews);
    } catch (err) {
        console.error(err);
        return res.status(500).send({ message: 'Internal server error.' });
    }
};

