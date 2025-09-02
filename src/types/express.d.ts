import { UserRole } from "@prisma/client";

declare global {
    namespace Express {
        interface User {
            id: string;
            role: string
        }

        interface Request {
            user?: User;
        }
    }
}