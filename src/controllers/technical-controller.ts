import { Request, Response } from "express";
import { hash } from "bcrypt";
import { prisma } from "@/database/prisma";
import { AppError } from "@/utils/AppError";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { DiskStorage } from "@/providers/disk-storage";

import { validateFile } from "@/utils/file-validation";

const validTimes = [
    "07:00", "08:00", "09:00", "10:00", "11:00", "12:00",
    "13:00", "14:00", "15:00", "16:00", "17:00", "18:00",
    "19:00", "20:00", "21:00", "22:00", "23:00"
];

class TechnicalController {

    // Cria um novo tecnico
    async create(request: Request, response: Response) {
        const bodySchema = z.object({
            name: z.string().trim().min(2, { message: "Nome é obrigatório" }),
            email: z.string().trim().email({ message: "E-mail inválido" }).toLowerCase(),
            password: z.string().min(6, { message: "A senha deve ter pelo menos 6 dígitos" }),
            availability: z.array(z.string()).optional(),
            avatarUrl: z.string().url().optional(),
        });

        const { name, email, password, avatarUrl } = bodySchema.parse(request.body);

        const userExists = await prisma.user.findUnique({ where: { email } });
        if (userExists) {
            throw new AppError("E-mail já cadastrado.", 400);
        }

        const provisionalPassword = await hash("123456", 8);

        const availability = request.body.availability ?? []

        const technical = await prisma.user.create({
            data: {
                name,
                email,
                password: provisionalPassword,
                role: UserRole.technician,
                avatarUrl,
                availability,
            },
        });

        response.status(201).json(technical);

    }

    // Lista todos os tecnicos
    async list(request: Request, response: Response) {
        const technicians = await prisma.user.findMany({
            where: { role: UserRole.technician },
            select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                availability: true,
            },
        });

        response.json(technicians);
    }

    // Atualiza perfil do técnico
    async update(request: Request, response: Response) {

        if (!request.user) {
            throw new AppError("Usuário não autenticado", 401);
        }

        const { id } = request.params;
        const userId = request.user.id;
        const userRole = request.user.role;

        if (userRole !== UserRole.admin && userId !== id) {
            throw new AppError("Não autorizado para atualizar este técnico", 403);
        }

        const bodySchema = z.object({
            name: z.string().optional(),
            email: z.string().email().optional(),
            availability: z.array(z.string()).optional(),
            avatarUrl: z.string().url().optional(),
        });

        const data = bodySchema.parse(request.body);

        if (Object.keys(data).length === 0) {
            throw new AppError("Nenhum campo fornecido para atualização", 400);
        }

        // Validação da disponibilidade usando lista fixa
        if (data.availability) {
            const allValid = data.availability.every(time => validTimes.includes(time));
            if (!allValid) {
                throw new AppError(
                    "Availability contém horários inválidos. Use apenas horários permitidos.",
                    400
                );
            }
        }

        // Verifica se o novo e-mail já está em uso por outro usuário
        if (data.email) {
            const existingEmail = await prisma.user.findFirst({
                where: {
                    email: data.email,
                    NOT: { id }
                }
            });

            if (existingEmail) {
                throw new AppError("E-mail já está em uso por outro técnico", 400);
            }
        }

        const updatedTechnician = await prisma.user.update({
            where: { id },
            data,
        });

        response.json(updatedTechnician);
    }


    async updateAvatar(request: Request, response: Response) {
        const { id } = request.params;

        if (!request.user) {
            throw new AppError("Usuário não autenticado", 401);
        }

        const userId = request.user.id;
        const userRole = request.user.role;

        if (userRole !== UserRole.admin && userId !== id) {
            throw new AppError("Não autorizado para atualizar este técnico", 403);
        }

        try {
            validateFile(request.file!); // valida o arquivo

            const diskStorage = new DiskStorage();

            const filename = await diskStorage.saveFile(request.file!.filename);
            const avatarUrl = `${process.env.BASE_URL}/uploads/${filename}`;

            // Busca o técnico para pegar o avatar antigo
            const technician = await prisma.user.findUnique({ where: { id } });

            if (!technician) {
                throw new AppError("Técnico não encontrado", 404);
            }

            if (technician.avatarUrl) {
                await diskStorage.deleteFile(technician.avatarUrl, "uploads");
            }

            const updatedTechnician = await prisma.user.update({
                where: { id },
                data: { avatarUrl: filename },
            });

            response.status(200).json({ avatarUrl });

        } catch (error) {
            if (request.file) {
                const diskStorage = new DiskStorage();
                await diskStorage.deleteFile(request.file.filename, "tmp");
            }

            throw error;
        }
    }

    async show(request: Request, response: Response) {
        const { id } = request.params;

        const technician = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                availability: true,
            },
        });

        if (!technician) {
            throw new AppError("Técnico não encontrado", 404);
        }

        response.json(technician);
    }


}

export { TechnicalController }