import request from "supertest";
import { hash } from "bcrypt";
import { app } from "@/app";
import { prisma } from "@/database/prisma";
import { ServiceCategory, TicketStatus } from "@prisma/client";

describe("TicketsController", () => {
    const ticketAdminEmail = `admin${Date.now()}@test.com`;
    const adminPassword = "123456";

    const ticketCustomerEmail = `customer${Date.now()}@test.com`;
    const customerPassword = "123456";

    const ticketTechnicianEmail = `tech${Date.now()}@test.com`;
    const technicianPassword = "123456";

    let customerId: string;
    let technicianId: string;

    beforeAll(async () => {
        // Limpa usuários de teste anteriores para evitar conflitos
        await prisma.user.deleteMany({
            where: {
                email: {
                    in: [ticketAdminEmail, ticketCustomerEmail, ticketTechnicianEmail],
                },
            },
        });

        // Cria usuário admin
        const hashedAdmin = await hash(adminPassword, 8);
        await prisma.user.create({
            data: {
                name: "Admin",
                email: ticketAdminEmail,
                password: hashedAdmin,
                role: "admin",
            },
        });

        // Cria usuário cliente
        const hashedCustomer = await hash(customerPassword, 8);
        const customer = await prisma.user.create({
            data: {
                name: "Cliente Teste",
                email: ticketCustomerEmail,
                password: hashedCustomer,
                role: "customer",
            },
        });
        customerId = customer.id;

        // Cria usuário técnico
        const hashedTech = await hash(technicianPassword, 8);
        const technician = await prisma.user.create({
            data: {
                name: "Técnico Testee",
                email: ticketTechnicianEmail,
                password: hashedTech,
                role: "technician",
            },
        });
        technicianId = technician.id;
    });

    afterAll(async () => {
        // Deletar registros em ordem respeitando relações

        // 1. Deletar ticketService relacionados aos tickets dos usuários de teste
        await prisma.ticketService.deleteMany({
            where: {
                ticket: {
                    OR: [
                        { customerId: { in: [customerId] } },
                        { technicianId: { in: [technicianId] } },
                    ],
                },
            },
        });

        // 2. Deletar tickets dos usuários de teste
        await prisma.ticket.deleteMany({
            where: {
                OR: [
                    { customerId: { in: [customerId] } },
                    { technicianId: { in: [technicianId] } },
                ],
            },
        });

        // 3. Deletar serviços de teste (supondo que tenha um padrão no nome)
        await prisma.service.deleteMany({
            where: {
                title: {
                    contains: "[TESTE]",
                },
            },
        });

        // 4. Deletar usuários de teste
        await prisma.user.deleteMany({
            where: {
                email: {
                    in: [ticketAdminEmail, ticketCustomerEmail, ticketTechnicianEmail],
                },
            },
        });

        await prisma.$disconnect();
    });

    it("Deve ser possível que o cliente crie um chamado", async () => {

        const service = await prisma.service.create({
            data: {
                title: "[TESTE] Serviço Teste",
                price: 100,
                active: true
            },
        });

        const login = await request(app).post("/sessions").send({
            email: ticketCustomerEmail,
            password: customerPassword,
        });

        const response = await request(app)
            .post("/tickets")
            .set("Authorization", `Bearer ${login.body.token}`)
            .send({
                title: "[TESTE] Chamado de Serviço",
                description: "teste",
                category: ServiceCategory.hardware,
                technicianId,
                serviceId: service.id
            });

        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty("id");
        expect(response.body.title).toBe("[TESTE] Chamado de Serviço");
    });

    it("Deve ser possível permitir que vários chamados sejam criados por um Cliente", async () => {
        const login = await request(app).post("/sessions").send({
            email: ticketCustomerEmail,
            password: customerPassword,
        });

        const technician = await prisma.user.findFirst({ where: { role: "technician" } });
        if (!technician) throw new Error("Técnico não encontrado para teste");

        // Criar serviço base para os chamados
        const service = await prisma.service.create({
            data: {
                title: "[TESTE] Serviço base para múltiplos chamados",
                price: 50,
                active: true,
            },
        });

        const create = (title: string) =>
            request(app)
                .post("/tickets")
                .set("Authorization", `Bearer ${login.body.token}`)
                .send({
                    title,
                    description: "Descrição do chamado",
                    category: ServiceCategory.hardware,
                    technicianId: technician.id,
                    serviceId: service.id,
                });

        const t1 = await create("[TESTE] Primeiro chamado");
        const t2 = await create("[TESTE] Segundo chamado");

        expect(t1.status).toBe(201);
        expect(t2.status).toBe(201);
    });


    it("Deve ser possível adicionar serviços a um chamado pelo técnico", async () => {

        const login = await request(app).post("/sessions").send({
            email: ticketTechnicianEmail,
            password: technicianPassword,
        });

        const ticket = await prisma.ticket.create({
            data: {
                title: "Chamado de Serviço",
                description: "teste",
                category: ServiceCategory.hardware,
                customerId,
                technicianId,
            },
        });

        // Cria um serviço adicional
        const service = await prisma.service.create({
            data: {
                title: "[TESTE] Limpeza adicional",
                price: 89,
            },
        });

        const res = await request(app)
            .post(`/tickets/${ticket.id}/services`)
            .set("Authorization", `Bearer ${login.body.token}`)
            .send({ serviceId: service.id });

        expect(res.status).toBe(201);
        expect(res.body.price).toBe(89);
    });

    it("Deve ser possível que o chamado exiba valores dos serviços e total", async () => {
        const login = await request(app).post("/sessions").send({
            email: ticketCustomerEmail,
            password: customerPassword,
        });

        const ticket = await prisma.ticket.create({
            data: {
                title: "Ticket com valores",
                description: "valores",
                category: ServiceCategory.software,
                customerId,
                technicianId,
            },
        });

        const s1 = await prisma.service.create({ data: { title: "[TESTE]S1", price: 50 } });
        const s2 = await prisma.service.create({ data: { title: "[TESTE]S2", price: 80 } });

        await prisma.ticketService.createMany({
            data: [
                { ticketId: ticket.id, serviceId: s1.id, price: s1.price },
                { ticketId: ticket.id, serviceId: s2.id, price: s2.price },
            ],
        });

        const res = await request(app)
            .get("/tickets")
            .set("Authorization", `Bearer ${login.body.token}`);

        const t = res.body.find((tk: any) => tk.id === ticket.id);
        const total = t.services.reduce((acc: number, s: any) => acc + s.price, 0);

        expect(t.services.length).toBe(2);
        expect(total).toBe(130);
    });

    it("Deve ser possível que o técnico ou admin consiga alterar status do chamado", async () => {
        const login = await request(app).post("/sessions").send({
            email: ticketTechnicianEmail,
            password: technicianPassword,
        });

        const ticket = await prisma.ticket.create({
            data: {
                title: "Ticket status",
                description: "status",
                category: ServiceCategory.hardware,
                customerId,
                technicianId,
            },
        });

        const res = await request(app)
            .patch(`/tickets/${ticket.id}/status`)
            .set("Authorization", `Bearer ${login.body.token}`)
            .send({ status: TicketStatus.InProgress });

        expect(res.status).toBe(200);
        expect(res.body.status).toBe(TicketStatus.InProgress);
    });
});
