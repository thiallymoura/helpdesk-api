import { Router } from "express";
import multer from "multer";

import uploadConfig from "@/configs/upload";

import { CustomersController } from "@/controllers/customers-controller";

import { ensureAuthenticated } from "@/middlewares/ensure-authenticated";
import { verifyUserAuthorization } from "@/middlewares/verify-user-authorization";

const customersRouter = Router();
const customersController = new CustomersController();
const upload = multer({
    ...uploadConfig.MULTER,
    limits: {
        fileSize: uploadConfig.MAX_FILE_SIZE,
    },
    fileFilter: (req, file, cb) => {
        if (uploadConfig.ACCEPTED_IMAGE_TYPES.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Tipo de arquivo inválido"));
        }
    },
});

customersRouter.use(ensureAuthenticated);

customersRouter.get(
    "/",
    verifyUserAuthorization(["admin"]),
    customersController.list
);

customersRouter.patch(
    "/:id",
    verifyUserAuthorization(["admin", "customer"]),
    customersController.update
);

customersRouter.delete(
    "/:id",
    verifyUserAuthorization(["admin", "customer"]),
    customersController.delete
);

customersRouter.patch(
    "/:id/avatar",
    verifyUserAuthorization(["customer"]),
    upload.single("file"),
    customersController.updateAvatar
);


export { customersRouter };
