import { Request, Response } from "express";
import { prisma } from "@/database/prisma";
import { AppError } from "@/utils/AppError";
import { z } from "zod";
import { TicketStatus, ServiceCategory } from "@prisma/client";

const ServicesEnum = z.nativeEnum(ServiceCategory);

class TicketsController {

    // Cria um novo chamado
    async create(request: Request, response: Response) {

        const bodySchema = z.object({
            title: z.string().trim().min(2, { message: "Título é obrigatório" }),
            description: z.string().trim().min(2, { message: "Descrição é obrigatório" }),
            category: ServicesEnum.optional().default(ServiceCategory.software),
            status: z.nativeEnum(TicketStatus).optional().default(TicketStatus.Open).optional(),
            technicianId: z.string().uuid(),
            serviceId: z.string().uuid().optional(),
        });

        const { title, category, description, status, technicianId, serviceId } = bodySchema.parse(request.body);

        // Verifica se o usuário existe
        if (!request.user?.id) {
            throw new AppError("Unauthorized", 401);
        }

        const baseService = await prisma.service.findFirst({
            where: { id: serviceId, active: true }
        });

        if (!baseService) {
            throw new AppError("Serviço principal inválido ou desativado");
        }

        const ticket = await prisma.ticket.create({
            data: {
                title,
                category,
                description,
                status,
                customer: {
                    connect: {
                        id: request.user.id,
                    }
                },
                technician: {
                    connect: {
                        id: technicianId
                    }
                },
                services: {
                    create: [{
                        serviceId: baseService.id,
                        price: baseService.price
                    }]
                }
            }
        });


        response.status(201).json(ticket);
    }

    // Listagem de chamados
    async list(request: Request, response: Response) {

        if (!request.user) {
            throw new AppError("Unauthorized", 401);
        }

        const user = request.user;

        let where = {};

        if (user.role === "customer") {
            where = { customerId: user.id };
        }

        if (user.role === "technician") {
            where = { technicianId: user.id };
        }

        const tickets = await prisma.ticket.findMany({
            where,
            include: {
                customer: true,
                technician: true,
                services: {
                    include: { service: true }
                }
            }
        });

        // console.log('Tickets encontrados:', tickets);

        response.status(200).json(tickets);
    }

    // Atualização de um chamado
    async update(request: Request, response: Response) {

        const { id } = request.params;

        const ticket = await prisma.ticket.findUnique({ where: { id } });

        if (!ticket) {
            throw new AppError("Chamado não encontrado", 404);
        }

        // const user = request.user;

        // Nenhum usuário pode alterar título ou descrição
        throw new AppError("Edição de chamados não é permitida", 403);

    }


    // Atualização de status do chamado
    async updateStatus(request: Request, response: Response) {

        const { id } = request.params;

        const { status } = z.object({
            status: z.nativeEnum(TicketStatus)
        }).parse(request.body);

        const ticket = await prisma.ticket.update({
            where: { id },
            data: { status }
        });

        response.json(ticket);
    }

    // Visualização de um chamado
    async show(req: Request, res: Response) {
        const { id } = req.params;

        try {
            const ticket = await prisma.ticket.findUnique({
                where: { id },
                include: {
                    customer: true,
                    technician: true,
                    services: {
                        include: { service: true }
                    }
                }
            });

            if (!ticket) {
                res.status(404).json({ message: "Chamado não encontrado" });
            }

            res.json(ticket);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: "Erro interno do servidor" });
        }
    }

    // Adição de serviço extra (técnico)
    async addService(request: Request, response: Response) {

        const { id } = request.params;

        if (!request.user) {
            throw new AppError("Unauthorized", 401);
        }

        const user = request.user;

        if (!user || user.role !== "technician") {
            throw new AppError("Apenas técnicos podem adicionar serviços", 403);
        }

        const { serviceId } = z.object({
            serviceId: z.string().uuid()
        }).parse(request.body);

        const service = await prisma.service.findFirst({
            where: { id: serviceId, active: true }
        });

        if (!service) {
            throw new AppError("Serviço inválido ou desativado");
        }

        const ticketService = await prisma.ticketService.create({
            data: {
                ticketId: id,
                serviceId: service.id,
                price: service.price
            }
        });

        response.status(201).json(ticketService);
    }

    // Remoção de serviço adicional
    async deleteService(request: Request, response: Response) {
        const { ticketId, serviceId } = request.params;

        if (!request.user) {
            throw new AppError("Unauthorized", 401);
        }

        const user = request.user;

        if (user.role !== "technician") {
            throw new AppError("Apenas técnicos podem remover serviços adicionais", 403);
        }

        // Busca o registro na tabela intermediária
        const ticketService = await prisma.ticketService.findFirst({
            where: {
                ticketId,
                serviceId,
            },
        });

        if (!ticketService) {
            throw new AppError("Serviço não encontrado neste chamado", 404);
        }

        // Deleta o registro com base no ID
        await prisma.ticketService.delete({
            where: {
                id: ticketService.id,
            },
        });

        response.status(204).send();
    }

}

export { TicketsController }