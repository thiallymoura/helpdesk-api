import { NextFunction, Request, RequestHandler, Response } from "express";
import { UserRole } from "@prisma/client";
import { AppError } from "@/utils/AppError";
import { prisma } from "@/database/prisma";
import { hash } from "bcrypt";
import { z } from "zod";


class UsersController {

    // Cria um novo usuário
    async create(request: Request, response: Response) {

        const bodySchema = z.object({
            name: z.string().trim().min(2, { message: "Nome é obrigatorio" }),
            email: z.string().trim().email({ message: "E-mail inválido" }).toLowerCase(),
            password: z.string().min(6, { message: "A senha deve ter pelo menos 6 dígitos" }),
            role: z.enum([UserRole.admin, UserRole.technician, UserRole.customer]).default("customer"),
        })

        // Valida o corpo da requisição
        const { name, email, password, role } = bodySchema.parse(request.body)

        // Verifica se ja existe um usuário com o mesmo e-mail
        const userWithSameEmail = await prisma.user.findFirst({ where: { email } })

        if (userWithSameEmail) {
            throw new AppError("Já existe um usuário cadastrado com esse e-mail", 400)
        }

        // Criptografa a senha
        const hashedPassword = await hash(password, 8)

        // Cria o usuário com  a senha criptografada
        await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role
            }
        })

        response.status(201).json()
    }

    async updateAvatar(req: Request, res: Response): Promise<void> {

        const user = await prisma.user.findUnique({ where: { id: req.user?.id } });

        if (!user) {
            res.status(404).json({ message: "User not found" });
            return;
        }

        await prisma.user.update({
            where: { id: req.user?.id },
            data: { avatarUrl: req.file?.filename },
        });

        res.json({ message: "Avatar atualizado com sucesso" });
    }


}

export { UsersController }