import request from "supertest";
import { hash } from "bcrypt";
import { app } from "@/app";
import { prisma } from "@/database/prisma";
import path from "path";

import uploadConfig from "@/configs/upload";
import { clearFolder } from "./test-utils";

describe("Editar perfil do técnico", () => {

    const adminEmail = `admin${Date.now()}@test.com`;
    const adminPassword = "123456";

    const technicianEmail = `tech${Date.now()}@test.com`;
    const technicianPassword = "123456";

    const createCustomerEmail = "testcustomer@excluir.com";

    const uniqueEmail = `cliente${Date.now()}@editavel.com`;

    const createTechnician = "techcreate@test.com";

    beforeAll(async () => {

        await prisma.user.deleteMany({
            where: {
                email: { in: [adminEmail, technicianEmail, createCustomerEmail, createTechnician, uniqueEmail] }
            }
        });

        // Cria admin
        const hashedAdminPassword = await hash(adminPassword, 8);
        await prisma.user.create({
            data: {
                name: "Admin",
                email: adminEmail,
                password: hashedAdminPassword,
                role: "admin"
            }
        });

        // Cria técnico
        const hashedTechnicianPassword = await hash(technicianPassword, 8);
        await prisma.user.create({
            data: {
                name: "Técnico Original",
                email: technicianEmail,
                password: hashedTechnicianPassword,
                role: "technician"
            },
        });

    });

    afterAll(async () => {

        await prisma.user.deleteMany({
            where: { email: technicianEmail },
        });

        await prisma.user.deleteMany({
            where: { email: adminEmail },
        });

        await prisma.user.deleteMany({
            where: { email: createTechnician },
        });

        await prisma.user.deleteMany({
            where: { email: createCustomerEmail },
        });

        await prisma.user.deleteMany({
            where: { email: uniqueEmail },
        });

        await prisma.$disconnect();
    });

    it("Deve ser possível o admin criar um tecnico", async () => {

        const loginResponse = await request(app).post("/sessions").send({
            email: adminEmail,
            password: adminPassword
        });

        const response = await request(app)
            .post("/technicians")
            .set("Authorization", `Bearer ${loginResponse.body.token}`)
            .send({
                name: "Técnico Novo",
                email: createTechnician,
                password: "123456"
            });

        const adminUser = await prisma.user.findUnique({
            where: { email: adminEmail }
        });

        if (!adminUser) throw new Error("Admin user not found");

        expect(response.status).toBe(201);
    })

    it("Deve ser possível o técnico listar todos os chamados atribuídos a ele", async () => {
        const loginResponse = await request(app).post("/sessions").send({
            email: technicianEmail,
            password: technicianPassword
        });

        const response = await request(app)
            .get("/tickets")
            .set("Authorization", `Bearer ${loginResponse.body.token}`)

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);

    })

    it("Deve ser possível o técnico editar seus dados", async () => {

        const loginResponse = await request(app).post("/sessions").send({
            email: technicianEmail,
            password: technicianPassword
        });

        const technician = await prisma.user.findUnique({
            where: { email: technicianEmail }
        });

        if (!technician) throw new Error("Técnico não encontrado");

        const response = await request(app)
            .patch(`/technicians/${technician.id}`)
            .set("Authorization", `Bearer ${loginResponse.body.token}`)
            .send({
                name: "Técnico Atualizado",
                email: technicianEmail
            });

        expect(response.status).toBe(200);
    })

    it("Deve ser possível o técnico enviar imagem para perfil", async () => {
        const loginResponse = await request(app).post("/sessions").send({
            email: technicianEmail,
            password: technicianPassword
        });

        const technician = await prisma.user.findUnique({
            where: { email: technicianEmail }
        });

        if (!technician) throw new Error("Técnico não encontrado");

        const avatarPath = path.resolve(__dirname, "avatar.png"); // caminho absoluto

        const response = await request(app)
            .patch(`/technicians/${technician.id}/avatar`)
            .set("Authorization", `Bearer ${loginResponse.body.token}`)
            .attach("file", avatarPath); // usa caminho absoluto

        expect(response.status).toBe(200);
    });

    it("Não deve ser possível um técnico criar um cliente", async () => {

        const loginResponse = await request(app).post("/sessions").send({
            email: technicianEmail,
            password: technicianPassword,
        });

        const response = await request(app)
            .post("/customers")
            .set("Authorization", `Bearer ${loginResponse.body.token}`)
            .send({
                name: "Cliente Teste",
                email: uniqueEmail,
                password: "123456",
                role: "customer",
            });

        expect(response.status).toBe(404);
    });

    it("Não deve ser possível o técnico alterar contas de clientes", async () => {
        // Cria um cliente para o teste
        const customer = await prisma.user.create({
            data: {
                name: "Cliente Teste",
                email: createCustomerEmail,
                password: await hash("123456", 8),
                role: "customer",
            },
        });

        // Login como técnico
        const loginResponse = await request(app).post("/sessions").send({
            email: technicianEmail,
            password: technicianPassword,
        });

        // Tentativa de alteração pelo técnico
        const response = await request(app)
            .patch(`/customers/${customer.id}`)
            .set("Authorization", `Bearer ${loginResponse.body.token}`)
            .send({
                name: "Nome Alterado",
            });

        expect(response.status).toBe(401); // ou 401, dependendo da sua regra

    });

    it("Não deve ser possível o técnico excluir contas de clientes", async () => {
        // Cria um cliente para o teste
        const customer = await prisma.user.create({
            data: {
                name: "Cliente Excluível",
                email: uniqueEmail,
                password: await hash("123456", 8),
                role: "customer",
            },
        });

        // Login como técnico
        const loginResponse = await request(app).post("/sessions").send({
            email: technicianEmail,
            password: technicianPassword,
        });

        // Tentativa de exclusão pelo técnico
        const response = await request(app)
            .delete(`/customers/${customer.id}`)
            .set("Authorization", `Bearer ${loginResponse.body.token}`);

        expect(response.status).toBe(401); // ou 401

    });

    it("Não deve permitir que o técnico crie chamados", async () => {

        const loginResponse = await request(app).post("/sessions").send({
            email: technicianEmail,
            password: technicianPassword,
        });

        const response = await request(app)
            .post("/tickets")
            .set("Authorization", `Bearer ${loginResponse.body.token}`)
            .send({
                title: "Chamado ilegal",
                description: "Não permitido",
            });

        expect(response.status).toBe(401);
    });

    afterAll(async () => {
        await clearFolder(uploadConfig.TMP_FOLDER);
        await clearFolder(uploadConfig.UPLOADS_FOLDER);
    });

});
