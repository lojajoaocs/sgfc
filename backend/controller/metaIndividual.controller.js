import prisma from '../db/db.js';
import { centsToMoneyBRL, stringToCentsBRL } from '../services/moneytocents.service.js';

BigInt.prototype.toJSON = function () {
    const int = Number.parseInt(this.toString());
    return int ?? this.toString();
};

export const getMetaIndividual = async (req, res, next) => {
    const { id } = req.body;
    try {
        const metaIndividual = await prisma.meta_Individual.findUnique({
            where: {
                id: id
            },
            relationLoadStrategy: "join",
            include: {
                meta: true,
                colaborador: true,
            }
        });
        if (!metaIndividual) {
            return res.status(404).json([]);
        }
        metaIndividual.valor_realizado = centsToMoneyBRL(metaIndividual.valor_realizado);
        metaIndividual.valor_meta = centsToMoneyBRL(metaIndividual.valor_meta);
        return res.status(200).json(metaIndividual);
    } catch (error) {
        next(error);

    }
};

export const createMetaIndividual = async (req, res, next) => {
    try {
        const { meta,
            colaborador,
            data_inicial,
            data_final,
            desafio_percentual = 30,
            super_meta_percentual = 50 } = req.body;

        let { valor_realizado = 0, valor_meta = 0 } = req.body;

        const di = new Date(data_inicial);
        const df = new Date(data_final);

        if (typeof valor_realizado === "string") {
            valor_realizado = stringToCentsBRL(valor_realizado);
        }

        if (typeof valor_meta === "string") {
            valor_meta = stringToCentsBRL(valor_meta);
        }

        const newRegister = await prisma.meta_Individual.create({
            data: {
                meta: { connect: { id: meta } },
                colaborador: { connect: { id: colaborador } },
                data_inicial: di,
                data_final: df,
                valor_realizado: valor_realizado,
                valor_meta: valor_meta,
                desafio_percentual: desafio_percentual,
                super_meta_percentual: super_meta_percentual
            }
        });
        return res.status(201).json(newRegister);
    } catch (error) {
        console.log('Error in createMetaIndividual Controller', error);
        next(error);
    }
};


export const deleteMetaIndividual = async (req, res, next) => {
    try {
        const { id } = req.body;

        await prisma.meta_Individual.delete({
            where: {
                id: id
            },
        });

        return res.status(200).json([]);

    } catch (error) {
        next(error);

    }
};

export const updateMetaIndividual = async (req, res, next) => {

    const { meta,
        colaborador,
        data_inicial,
        data_final,
        desafio_percentual,
        super_meta_percentual,
        ativo } = req.body;

    const { id } = req.body;

    let { valor_realizado, valor_meta } = req.body;

    let colaboradorUpdate = {}
    let metaUpdate = {}
    let di, df;

    if (data_inicial) {
        di = new Date(`${data_inicial}T00:00:00-03:00`);
    }

    if (data_final) {
        df = new Date(`${data_final}T00:00:00-03:00`);
    }

    try {

        let metaIndividual = await prisma.meta_Individual.findUnique({
            where: {
                id: id
            },
        });

        if (typeof valor_realizado === "string" && !null) {
            valor_realizado = stringToCentsBRL(valor_realizado);
        }

        if (typeof valor_meta === "string" && !null) {
            valor_meta = stringToCentsBRL(valor_meta);
        }

        if (colaborador) {
            colaboradorUpdate = { connect: { id: colaborador } }
        }

        if (meta) {
            metaUpdate = { connect: { id: meta } }
        }



        metaIndividual = await prisma.meta_Individual.update({
            where: {
                id: id
            },
            data: {
                meta: metaUpdate,
                colaborador: colaboradorUpdate,
                data_inicial: di || metaIndividual.data_inicial,
                data_final: df || metaIndividual.data_final,
                valor_realizado: valor_realizado || metaIndividual.valor_realizado,
                valor_meta: valor_meta || metaIndividual.valor_meta,
                desafio_percentual: desafio_percentual,
                super_meta_percentual: super_meta_percentual,
                ativo: ativo === undefined ? meta.ativo : ativo,
            }
        });

        return res.status(201).json(metaIndividual);


    } catch (error) {
        next(error);

    }
}

export const getAllMetaIndividual = async (req, res, next) => {
    try {
        const metaIndividual = await prisma.meta_Individual.findMany({
            relationLoadStrategy: "join",
            include: {
                meta: true,
                colaborador: true,
            }
        });

        if (metaIndividual.length === 0) {
            return res.status(200).json([]);
        }
        metaIndividual.forEach(metaIndividual => {
            metaIndividual.valor_meta = centsToMoneyBRL(metaIndividual.valor_meta);
            metaIndividual.valor_realizado = centsToMoneyBRL(metaIndividual.valor_realizado);
        });
        return res.status(200).json(metaIndividual);

    } catch (error) {
        next(error);

    }
};
export const getAllMetaIndividualByUser = async (req, res, next) => {

    const { user_id: id } = req.body;

    try {
        const metaIndividual = await prisma.meta_Individual.findMany({
            where: {
                colaborador: {
                    id: id
                }
            },
            relationLoadStrategy: "join",
            include: {
                meta: true,
                colaborador: true,
            }
        });

        if (metaIndividual.length === 0) {
            return res.status(200).json([]);
        }
        return res.status(200).json(metaIndividual);

    } catch (error) {
        next(error);

    }
};


