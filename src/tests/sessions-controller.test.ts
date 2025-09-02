import { prisma } from "@/database/prisma";
import request from "supertest";
import { hash } from "bcrypt";
import { app } from "../app";

describe("SessionsController", () => {

    let user_id: string;

    // Deleta o usuario depois de fazer o teste
    afterAll(async () => {

        if (user_id) {
            await prisma.user.delete({ where: { id: user_id } });
        }
    })

    it("Deve ser possível iniciar uma sessão com um usuário existente", async () => {

        const email = `testsession@hotmail.com`;
        const password = "123456";
        const hashedPassword = await hash(password, 8);
        const user = await prisma.user.create({
            data: {
                name: "Test session user",
                email,
                password: hashedPassword
            }
        })

        const sessionResponse = await request(app).post("/sessions").send({
            email,
            password
        });

        expect(sessionResponse.status).toBe(200);
        expect(sessionResponse.body.token).toEqual(expect.any(String));

        user_id = user.id;
    });

    it("Não deve ser possível iniciar uma sessão com um usuário inexistente", async () => {

        const email = `test${Date.now()}@hotmail.com`;
        const password = "123456";

        const sessionResponse = await request(app).post("/sessions").send({
            email,
            password
        });

        expect(sessionResponse.status).toBe(401);
    });

})