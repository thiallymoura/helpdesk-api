import { Request, Response, NextFunction } from "express";

import { AppError } from "@/utils/AppError";

// Função de middleware para verificar a autorização do usuário
function verifyUserAuthorization(role: string[]) { // Permite passar mais de uma permissão

    return (request: Request, response: Response, next: NextFunction) => {

        // Verifica se o usuário não está logado ou se ele possui a permissão necessária
        if (!request.user || !role.includes(request.user.role)) { //
            throw new AppError("Unauthorized", 401);
        }

        // Verifica se o usuário possui a permissão necessária
        if (!role.includes(request.user.role)) {
            throw new AppError("Forbidden", 403);
        }

        // Prosseguir para o próximo middleware
        return next();
    }
}

export { verifyUserAuthorization };