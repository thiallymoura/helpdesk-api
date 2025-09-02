import { Request, Response } from "express";
import { prisma } from "@/database/prisma";
import { AppError } from "@/utils/AppError";
import { authConfig } from "@/configs/auth";
import { sign } from "jsonwebtoken";
import { compare } from "bcrypt";
import { z } from "zod";

class SessionsController {

    // Cria uma nova sessão 
    async create(request: Request, response: Response) {

        // definindo o corpo da requisição
        const bodySchema = z.object({
            email: z.string().trim().email({ message: "E-mail inválido" }).toLowerCase(),
            password: z.string()
        })

        // Valida o corpo da requisição
        const { email, password } = bodySchema.parse(request.body)

        const user = await prisma.user.findFirst({ where: { email } })

        // verifica se o usuário existe
        if (!user) {
            throw new AppError("E-mail ou senha inválido", 401)
        }

        const passwordMatched = await compare(password, user.password)

        if (!passwordMatched) {
            throw new AppError("E-mail ou senha inválido", 401)
        }

        const { secret, expiresIn } = authConfig.jwt

        const token = sign({ role: user.role }, secret, {
            subject: user.id,
            expiresIn,
        }
        )

        // recupera e remove a senha
        const { password: _, ...userWithoutPassword } = user

        response.json({ token, user: userWithoutPassword });

    }
}


export { SessionsController }