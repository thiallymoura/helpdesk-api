import request from "supertest";
import { prisma } from "@/database/prisma";
import { app } from "@/app";

describe("UsersController", () => {


    afterEach(async () => {
        await prisma.user.deleteMany({
            where: { email: "cliente@example.com" }
        });
    });

    it("Deve ser possível criar uma conta", async () => {

        const response = await request(app).post("/users").send({
            name: "Cliente Teste",
            email: "cliente@example.com",
            password: "123456",
            role: "customer",
        });

        expect(response.status).toBe(201);

        const user = await prisma.user.findUnique({
            where: { email: "cliente@example.com" }
        });

        expect(user).not.toBeNull();
        expect(user?.name).toBe("Cliente Teste");


    });

});