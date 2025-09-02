import { Request, Response } from "express";
import { prisma } from "@/database/prisma";
import { AppError } from "@/utils/AppError";
import { UserRole } from "@prisma/client";
import { DiskStorage } from "@/providers/disk-storage";

import { validateFile } from "@/utils/file-validation";

class CustomersController {

    // Listar clientes - apenas admin
    async list(request: Request, response: Response) {

        if (!request.user) {
            throw new AppError("Usuário não autenticado", 401);
        }
        if (request.user.role !== UserRole.admin) {
            throw new AppError("Acesso negado", 403);
        }

        const customers = await prisma.user.findMany({
            where: { role: UserRole.customer },
            select: { id: true, name: true, email: true, createdAt: true },
        });

        response.json(customers);
    }


    // Editar perfil do cliente 
    async update(request: Request, response: Response) {

        const loggedUser = request.user;
        const customerIdToEdit = request.params.id;

        if (!loggedUser) {
            throw new AppError("Usuário não autenticado", 401);
        }

        if (loggedUser.role !== "admin" && loggedUser.id !== customerIdToEdit) {
            throw new AppError("Você não tem permissão para editar este cliente", 403);
        }

        const { name, email, profileImage } = request.body;

        if (email) {
            const existingEmail = await prisma.user.findFirst({
                where: {
                    email,
                    NOT: { id: customerIdToEdit }
                }
            });

            if (existingEmail) {
                throw new AppError("Este e-mail já está em uso", 400);
            }
        }

        const updatedCustomer = await prisma.user.update({
            where: { id: customerIdToEdit },
            data: {
                name,
                email,
                avatarUrl: profileImage,
            },
        });

        response.json(updatedCustomer);
    }

    // Deletar um cliente 
    async delete(request: Request, response: Response) {
        const { id } = request.params;

        if (!request.user) {
            throw new AppError("Usuário não autenticado", 401);
        }

        const isAdmin = request.user.role === "admin";

        // Só pode excluir se for admin ou o próprio usuário
        if (!isAdmin && request.user.id !== id) {
            throw new AppError("Você não tem permissão para excluir este cliente", 403);
        }

        await prisma.ticket.deleteMany({
            where: { customerId: id }
        });

        await prisma.user.delete({
            where: { id }
        });

        response.status(204).send();
    }


    async updateAvatar(request: Request, response: Response) {
        const { id } = request.params;

        if (!request.user) {
            throw new AppError("Usuário não autenticado", 401);
        }

        const userId = request.user.id;
        const userRole = request.user.role;

        // Cliente só pode atualizar o próprio avatar (admin pode tudo)
        if (userRole !== UserRole.admin && userId !== id) {
            throw new AppError("Não autorizado para atualizar este cliente", 403);
        }

        try {
            validateFile(request.file!);

            const diskStorage = new DiskStorage();

            const filename = await diskStorage.saveFile(request.file!.filename);

            // Busca cliente para pegar avatar antigo
            const customer = await prisma.user.findUnique({ where: { id } });

            if (!customer) {
                throw new AppError("Cliente não encontrado", 404);
            }

            if (customer.avatarUrl) {
                await diskStorage.deleteFile(customer.avatarUrl, "uploads");
            }

            const updatedCustomer = await prisma.user.update({
                where: { id },
                data: { avatarUrl: filename },
            });

            response.status(200).json({
                message: "Avatar atualizado com sucesso",
                avatarUrl: updatedCustomer.avatarUrl,
            });
        } catch (error) {
            if (request.file) {
                const diskStorage = new DiskStorage();
                await diskStorage.deleteFile(request.file.filename, "tmp");
            }

            throw error;
        }
    }

}

export { CustomersController };
