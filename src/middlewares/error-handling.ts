import { AppError } from "@/utils/AppError";
import { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

// Middleware de tratamento de erros
export const errorHandling: ErrorRequestHandler = (error, request, response, next) => {

    // verifica se é o erro lançado pelo AppError
    if (error instanceof AppError) {
        response.status(error.statusCode).json({ message: error.message });
        return
    }

    // verifica se é o erro lançado pelo zod
    if (error instanceof ZodError) {
        response.status(400).json({
            message: "Validation error",
            issues: error.format()
        })
        return
    }

    // caso seja um erro desconhecido
    response.status(500).json({ message: error.message });
    return

};
