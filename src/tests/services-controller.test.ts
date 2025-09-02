import request from "supertest";
import { hash } from "bcrypt";
import { app } from "@/app";
import { prisma } from "@/database/prisma";

describe("Editar perfil do técnico", () => {

    const adminEmail = `admin${Date.now()}@test.com`;
    const adminPassword = "123456";

    const technicianEmail = `tech${Date.now()}@test.com`;
    const technicianPassword = "123456";

    const createTechnician = "techcreate@test.com";

    const createTest = "test";

    beforeAll(async () => {

        // Limpar os usuários com os emails usados no teste
        await prisma.user.deleteMany({
            where: {
                email: { in: [adminEmail, technicianEmail, createTechnician] }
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

        await prisma.service.deleteMany({
            where: { title: createTest },
        });

        await prisma.user.deleteMany({
            where: { email: createTechnician },
        });

        await prisma.service.deleteMany({
            where: {
                title: "Serviço Invisível"
            }
        });

        await prisma.$disconnect();
    });


    it("Deve ser possível que o admin crie um serviço", async () => {

        const loginResponse = await request(app).post("/sessions").send({
            email: adminEmail,
            password: adminPassword
        });


        const response = await request(app)
            .post("/services")
            .set("Authorization", `Bearer ${loginResponse.body.token}`)
            .send({
                title: createTest,
                price: 200,
            });

        expect(response.status).toBe(201);
    })

    it("Deve ser possível que o admin edite um serviço", async () => {

        const loginResponse = await request(app).post("/sessions").send({
            email: adminEmail,
            password: adminPassword
        });

        const service = await prisma.service.create({
            data: {
                title: createTest,
                price: 100,
                active: true
            }
        });

        const response = await request(app)
            .patch(`/services/${service.id}`)
            .set("Authorization", `Bearer ${loginResponse.body.token}`)
            .send({
                title: createTest,
                price: 200
            });

        expect(response.status).toBe(200);
        expect(response.body.price).toBe(200);
    });

    it("Não deve ser possível editar um serviço inexistente", async () => {
        const loginResponse = await request(app).post("/sessions").send({
            email: adminEmail,
            password: adminPassword
        });

        const response = await request(app)
            .patch("/services/fake-id")
            .set("Authorization", `Bearer ${loginResponse.body.token}`)
            .send({
                title: "Teste"
            });

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Serviço não encontrado");
    });

    it("Não deve permitir usuário sem permissão editar um serviço", async () => {

        const loginResponse = await request(app).post("/sessions").send({
            email: technicianEmail,
            password: technicianPassword
        });

        const service = await prisma.service.create({
            data: {
                title: createTest,
                price: 100
            }
        });

        const response = await request(app)
            .patch(`/services/${service.id}`)
            .set("Authorization", `Bearer ${loginResponse.body.token}`)
            .send({
                title: createTest,
            });

        expect(response.status).toBe(401);
    });

    it("Deve ser possível que o admin desative um serviço", async () => {

        const loginResponse = await request(app).post("/sessions").send({
            email: adminEmail,
            password: adminPassword
        });

        const service = await prisma.service.create({
            data: {
                title: createTest,
                price: 200,
            }
        });

        const response = await request(app)
            .delete(`/services/${service.id}/deactivate`)
            .set("Authorization", `Bearer ${loginResponse.body.token}`);

        expect(response.status).toBe(200);

        const updatedService = await prisma.service.findUnique({ where: { id: service.id } });
        expect(updatedService?.active).toBe(false);
    });

    it("Não deve ser possível retornar serviços com active = false na listagem", async () => {
        const loginResponse = await request(app).post("/sessions").send({
            email: adminEmail,
            password: adminPassword
        });

        await prisma.service.create({
            data: {
                title: "Serviço Invisível",
                price: 123,
                active: false,
                deletedAt: new Date()
            }
        });

        const response = await request(app)
            .get("/services")
            .set("Authorization", `Bearer ${loginResponse.body.token}`);

        const titles = response.body.map((s: any) => s.title);
        expect(titles).not.toContain("Serviço Invisível");
    });


})
