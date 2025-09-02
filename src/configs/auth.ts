import { SignOptions } from "jsonwebtoken";

interface AuthConfig {
    jwt: {
        secret: string;
        expiresIn: SignOptions["expiresIn"]; // ou: string | number
    };
}

export const authConfig: AuthConfig = {
    jwt: {
        secret: "thially",
        expiresIn: "1d", // ou um número: 86400
    },
};
