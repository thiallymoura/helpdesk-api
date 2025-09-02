import { Router } from "express";
import multer from "multer";

import { UsersController } from "@/controllers/users-controller";
import uploadConfig from "@/configs/upload";
import { ensureAuthenticated } from "@/middlewares/ensure-authenticated";
import { verifyUserAuthorization } from "@/middlewares/verify-user-authorization";

const usersRouter = Router();
const usersController = new UsersController();

const upload = multer(uploadConfig.MULTER);

// rota para criar usuário
usersRouter.post("/", usersController.create);

// rota de upload de avatar
usersRouter.patch(
    "/avatar",
    ensureAuthenticated,
    upload.single("avatar"),
    verifyUserAuthorization(["technician", "customer", "admin"]),
    usersController.updateAvatar
);

export { usersRouter };
