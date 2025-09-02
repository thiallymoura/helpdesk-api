import { Router } from "express";

import { usersRouter } from "./users-routes";
import { sessionsRouter } from "./sessions-routes";

import { technicalRouter } from "./technical-routes";
import { servicesRouter } from "./services-routes";
import { ticketsRouter } from "./tickets-routes";
import { customersRouter } from "./customers-routes";



const routes = Router();

// Rotas de públicas
routes.use("/users", usersRouter);
routes.use("/sessions", sessionsRouter);

// Rotas privadas
routes.use("/technicians", technicalRouter);
routes.use("/services", servicesRouter);
routes.use("/tickets", ticketsRouter);
routes.use("/customers", customersRouter);



export { routes }