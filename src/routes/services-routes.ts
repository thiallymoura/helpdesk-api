import { Router } from "express";

import { ServicesController } from "@/controllers/services-controller";

import { ensureAuthenticated } from "@/middlewares/ensure-authenticated";
import { verifyUserAuthorization } from "@/middlewares/verify-user-authorization";

const servicesRouter = Router();
const servicesController = new ServicesController();

servicesRouter.post(
    "/",
    ensureAuthenticated,
    verifyUserAuthorization(["admin"]),
    servicesController.create
);

servicesRouter.get(
    "/",
    ensureAuthenticated,
    verifyUserAuthorization(["admin", "customer", "technician"]),
    servicesController.list
);

servicesRouter.patch(
    "/:id",
    ensureAuthenticated,
    verifyUserAuthorization(["admin"]),
    servicesController.update
);

servicesRouter.delete(
    "/:id/deactivate",
    ensureAuthenticated,
    verifyUserAuthorization(["admin"]),
    servicesController.deactivate
);

servicesRouter.get(
    "/:id",
    ensureAuthenticated,
    verifyUserAuthorization(["admin", "customer"]),
    servicesController.show
);


export { servicesRouter }