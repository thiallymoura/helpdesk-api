import request from "supertest";
import { hash } from "bcrypt";
import { app } from "@/app";
import { prisma } from "@/database/prisma";
import { TicketStatus, ServiceCategory } from "@prisma/client";
import path from "path";

import uploadConfig from "@/configs/upload";
import { clearFolder } from "./test-utils";


describe("CustomersController", () => {

    const adminEmail = `admin${Date.now()}@test.com`;
    const adminPassword = "123456";

    let customerId: string;
    const customerEmail = `customer${Date.now()}@test.com`;
    const customerPassword = "123456";

    const customer2Email = "cliente2@teste.com";

    const technicianEmail = `tech${Date.now()}@test.com`;
    const technicianPassword = "123456";

    const uniqueEmail = `cliente${Date.now()}@editavel.com`;

    let mainServiceId: string;

    let dynamicTechnicianId: string;

    beforeAll(async () => {

        // cria um serviço ativo para usar no teste
        const service = await prisma.service.create({
            data: {
                title: "Serviço Principal de Teste",
                active: true,
                price: 100,

            }
        });

        mainServiceId = service.id;

        await prisma.user.deleteMany({
            where: {
                email: { in: [adminEmail, customerEmail, customer2Email, uniqueEmail] }
            }
        });

        const hasheAdminPassword = await hash(adminPassword, 8);
        await prisma.user.create({
            data: {
                name: "Admin",
                email: adminEmail,
                password: hasheAdminPassword,
                role: "admin",
            },
        });


        const hasheCustomerPassword = await hash(customerPassword, 8);
        const customer = await prisma.user.create({
            data: {
                name: "Cliente Teste",
                email: customerEmail,
                password: hasheCustomerPassword,
                role: "customer",
            },
        });

        customerId = customer.id;

        const existingTech = await prisma.user.findFirst({ where: { role: "technician" } });
        const hasheTechnicianPassword = await hash(technicianPassword, 8);
        if (!existingTech) {
            await prisma.user.create({
                data: {
                    name: "Tech Test",
                    email: technicianEmail,
                    password: hasheTechnicianPassword,
                    role: "technician",
                }
            });
        }
    });

    afterAll(async () => {
        // Delete os relacionamentos entre tickets e serviços primeiro
        await prisma.ticketService.deleteMany({
            where: {
                ticket: {
                    customer: {
                        email: { in: [adminEmail, customerEmail, customer2Email, uniqueEmail] }
                    }
                }
            }
        });

        // Depois delete os tickets
        await prisma.ticket.deleteMany({
            where: {
                customer: {
                    email: { in: [adminEmail, customerEmail, customer2Email, uniqueEmail] }
                }
            }
        });

        // Depois delete os usuários
        await prisma.user.deleteMany({
            where: {
                email: { in: [adminEmail, customerEmail, customer2Email, uniqueEmail] }
            }
        });


        // Apaga o serviço criado no teste
        await prisma.service.deleteMany({
            where: {
                title: "Serviço Principal de Teste",
                price: 100,
                active: true,
            }
        });

        if (dynamicTechnicianId) {
            await prisma.user.delete({
                where: { id: dynamicTechnicianId }
            });
        }
        await prisma.$disconnect();
    });


    it("Deve ser possível que o admin liste todos os clientes", async () => {

        const login = await request(app).post("/sessions").send({
            email: adminEmail,
            password: adminPassword,
        });

        const response = await request(app)
            .get("/customers")
            .set("Authorization", `Bearer ${login.body.token}`);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
    });

    it("Deve ser possível que o admin edite o perfil de um cliente", async () => {
        const login = await request(app).post("/sessions").send({
            email: adminEmail,
            password: adminPassword,
        });

        const response = await request(app)
            .patch(`/customers/${customerId}`)
            .set("Authorization", `Bearer ${login.body.token}`)
            .send({
                name: "Editado pelo Admin",
                email: customerEmail,
            });

        expect(response.status).toBe(200);
        expect(response.body.name).toBe("Editado pelo Admin");
    });


    it("Não deve ser possível que um cliente liste todos os clientes", async () => {

        const login = await request(app)
            .post("/sessions").
            send({
                email: customerEmail,
                password: customerPassword,
            });

        const response = await request(app)
            .get("/customers")
            .set("Authorization", `Bearer ${login.body.token}`);

        expect(response.status).toBe(401);
    });

    it("Deve ser possível que o próprio cliente edite seu perfil", async () => {
        const login = await request(app).post("/sessions").send({
            email: customerEmail,
            password: customerPassword,
        });

        const response = await request(app)
            .patch(`/customers/${customerId}`)
            .set("Authorization", `Bearer ${login.body.token}`)
            .send({
                name: "Cliente Atualizado",
                email: customerEmail,
            });

        expect(response.status).toBe(200);
        expect(response.body.name).toBe("Cliente Atualizado");
    });

    it("Deve permitir que o cliente envie uma imagem de perfil", async () => {
        const login = await request(app).post("/sessions").send({
            email: customerEmail,
            password: customerPassword,
        });

        const customer = await prisma.user.findUnique({
            where: { email: customerEmail },
        });

        const avatarPath = path.resolve(__dirname, "avatar.png");

        const response = await request(app)
            .patch(`/customers/${customer!.id}/avatar`)
            .set("Authorization", `Bearer ${login.body.token}`)
            .attach("file", avatarPath);

        expect(response.status).toBe(200);
        expect(response.body.avatarUrl).toBeDefined();
    });

    it("Deve ser possível o cliente excluir sua conta", async () => {
        const login = await request(app).post("/sessions").send({
            email: customerEmail,
            password: customerPassword,
        });

        const response = await request(app)
            .delete(`/customers/${customerId}`)
            .set("Authorization", `Bearer ${login.body.token}`);

        expect(response.status).toBe(204);

        const customer = await prisma.user.create({
            data: {
                name: "Cliente Teste",
                email: customerEmail,
                password: await hash(customerPassword, 8),
                role: "customer",
            },
        });

        customerId = customer.id;
    });

    it("Não deve ser possível que um cliente exclua outro cliente", async () => {
        const login = await request(app).post("/sessions").send({
            email: customer2Email,
            password: customerPassword,
        });

        const response = await request(app)
            .delete(`/customers/${customerId}`)
            .set("Authorization", `Bearer ${login.body.token}`);

        expect(response.status).toBe(401);
    });

    it("Deve ser possível o cliente escolher um técnico na criação do chamado", async () => {

        // Faz login do cliente
        const login = await request(app).post("/sessions").send({
            email: customerEmail,
            password: customerPassword
        });
        expect(login.status).toBe(200);
        expect(login.body.token).toBeDefined();

        // Pega um técnico do banco
        const technician = await prisma.user.findFirst({ where: { role: "technician" } });
        expect(technician).not.toBeNull();

        const mainService = await prisma.service.findFirst({ where: { active: true } });
        expect(mainService).not.toBeNull();

        // Cria chamado com técnico escolhido
        const response = await request(app)
            .post("/tickets")
            .set("Authorization", `Bearer ${login.body.token}`)
            .send({
                title: "Problema com sistema",
                description: "Detalhes do problema",
                category: ServiceCategory.software,
                technicianId: technician!.id,
                serviceId: mainService!.id,
            });

        // console.log("Response status:", response.status);
        // console.log("Response body:", response.body);

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty("id");
        expect(response.body.technicianId).toBe(technician!.id);
        expect(response.body.customerId).toBeDefined();
    });


    it("Deve ser possível o cliente visualizar o histórico dos seus chamados", async () => {

        const login = await request(app).post("/sessions").send({
            email: customerEmail,
            password: customerPassword
        });

        // console.log("Login response body:", login.body);

        const response = await request(app)
            .get("/tickets")
            .set("Authorization", `Bearer ${login.body.token}`);

        expect(response.status).toBe(200);

    });


    it("Não deve permitir que o cliente altere a conta de outro usuário", async () => {

        const login = await request(app).post("/sessions").send({
            email: customerEmail,
            password: customerPassword
        });

        const outroCliente = await prisma.user.create({
            data: {
                name: "Outro",
                email: uniqueEmail,
                password: await hash("123456", 8),
                role: "customer"
            }
        });

        const response = await request(app)
            .patch(`/customers/${outroCliente.id}`)
            .set("Authorization", `Bearer ${login.body.token}`)
            .send({ name: "Tentativa de invasão" });

        expect(response.status).toBe(403);
    });

    it("Não deve permitir que o cliente edite um chamado já criado", async () => {

        const login = await request(app).post("/sessions").send({
            email: customerEmail,
            password: customerPassword
        });

        const customer = await prisma.user.findUnique({
            where: { email: customerEmail }
        });

        const technician = await prisma.user.create({
            data: {
                name: "Técnico Testee",
                email: `tech${Date.now()}@test.com`,
                password: await hash("123456", 8),
                role: "technician"
            }
        });
        dynamicTechnicianId = technician.id;

        // console.log("Login response body:", login.body);

        const chamado = await prisma.ticket.create({
            data: {
                title: "Chamado original",
                description: "Erro X",
                status: TicketStatus.Open,
                category: ServiceCategory.hardware,
                customerId: customer!.id,
                technicianId: technician.id,
            }
        });

        const response = await request(app)
            .patch(`/tickets/${chamado.id}`)
            .set("Authorization", `Bearer ${login.body.token}`)
            .send({ title: "Alterado pelo cliente" });

        expect(response.status).toBe(401);
    });

    afterAll(async () => {
        await clearFolder(uploadConfig.TMP_FOLDER);
        await clearFolder(uploadConfig.UPLOADS_FOLDER);
    });

})