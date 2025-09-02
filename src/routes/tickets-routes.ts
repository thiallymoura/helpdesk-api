import { Router } from "express";

import { TicketsController } from "../controllers/tickets-controller";

import { ensureAuthenticated } from "../middlewares/ensure-authenticated";
import { verifyUserAuthorization } from "../middlewares/verify-user-authorization";

const ticketsRouter = Router();
const ticketsController = new TicketsController();

ticketsRouter.use(ensureAuthenticated);

ticketsRouter.post(
    "/",
    verifyUserAuthorization(["customer"]),
    ticketsController.create
);

ticketsRouter.get(
    "/",
    verifyUserAuthorization(["admin", "technician", "customer"]),
    ticketsController.list
);

ticketsRouter.get(
    "/:id",
    verifyUserAuthorization(["admin", "technician", "customer"]),
    ticketsController.show
);

ticketsRouter.patch(
    "/:id",
    ensureAuthenticated,
    verifyUserAuthorization(["admin", "technician"]),
    ticketsController.update
);

ticketsRouter.patch(
    "/:id/status",
    verifyUserAuthorization(["admin", "technician"]),
    ticketsController.updateStatus
);

ticketsRouter.post(
    "/:id/services",
    verifyUserAuthorization(["technician"]),
    ticketsController.addService
);

ticketsRouter.delete(
    "/:ticketId/services/:serviceId",
    verifyUserAuthorization(["technician"]),
    ticketsController.deleteService
);


export { ticketsRouter }