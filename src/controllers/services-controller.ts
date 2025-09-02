import { Request, Response } from "express";
import { prisma } from "@/database/prisma";
import { AppError } from "@/utils/AppError";
import { z } from "zod";


// Cria um novo serviço
class ServicesController {

    // Cria um novo serviço 
    async create(request: Request, response: Response) {

        const bodySchema = z.object({
            title: z.string().trim().min(2, { message: "Nome do serviço é obrigatório" }),
            price: z.number().min(1, { message: "Preço é obrigatório" }),
            active: z.boolean().default(true),
        });

        const { title, price, active } = bodySchema.parse(request.body);

        const service = await prisma.service.create({
            data: {
                title,
                price,
                active
            }
        });

        response.status(201).json(service);
    }

    // Lista todos os serviços
    async list(request: Request, response: Response) {
        const services = await prisma.service.findMany({
            where: { active: true }
        });

        response.json(services);
    }

    // Atualiza um serviço
    async update(request: Request, response: Response) {
        const { id } = request.params;

        const schema = z.object({
            title: z.string().min(1).optional(),
            price: z.number().positive().optional(),
            active: z.boolean().optional(),
        });

        const data = schema.parse(request.body);

        const existingService = await prisma.service.findUnique({ where: { id } });

        if (!existingService) {
            throw new AppError("Serviço não encontrado", 404);
        }

        const updatedService = await prisma.service.update({
            where: { id },
            data,
        });

        response.status(200).json(updatedService);
    }

    // Desativa um serviço
    async deactivate(request: Request, response: Response) {
        const { id } = request.params;

        const service = await prisma.service.findUnique({ where: { id } });

        if (!service) {
            throw new AppError("Serviço não encontrado", 404);
        }

        if (!service.active) {
            throw new AppError("Serviço já está desativado", 400);
        }

        const updated = await prisma.service.update({
            where: { id },
            data: {
                active: false,
                deletedAt: new Date(),
            }
        });

        response.status(200).json(updated);
    }

    async show(request: Request, response: Response) {
        const { id } = request.params;

        const service = await prisma.service.findUnique({
            where: { id },
        });

        if (!service) {
            throw new AppError("Serviço não encontrado", 404);
        }

        response.json(service);
    }

}

export { ServicesController }