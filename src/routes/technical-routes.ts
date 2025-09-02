import { Router } from "express";
import multer from "multer";

import { TechnicalController } from "../controllers/technical-controller";

import { ensureAuthenticated } from "../middlewares/ensure-authenticated";
import { verifyUserAuthorization } from "../middlewares/verify-user-authorization";
import uploadConfig from "@/configs/upload"; // importação do seu config multer

const technicalRouter = Router();
const technicalController = new TechnicalController();

technicalRouter.use(ensureAuthenticated);

// Crie a instância do multer usando a configuração exportada
const upload = multer(uploadConfig.MULTER);

technicalRouter.post("/", verifyUserAuthorization(["admin"]), technicalController.create);
technicalRouter.get("/", verifyUserAuthorization(["admin", "customer"]), technicalController.list);
technicalRouter.patch("/:id", technicalController.update);
technicalRouter.get("/:id", verifyUserAuthorization(["admin"]), technicalController.show);

technicalRouter.patch(
    "/:id/avatar",
    verifyUserAuthorization(["technician"]),
    upload.single("file"),
    technicalController.updateAvatar
);



export { technicalRouter };