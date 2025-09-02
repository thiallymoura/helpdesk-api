import uploadConfig from "@/configs/upload";
import { AppError } from "@/utils/AppError";

export function validateFile(file: Express.Multer.File) {
    if (!file) {
        throw new AppError("Nenhum arquivo enviado", 400);
    }

    const { mimetype, size } = file;

    if (!uploadConfig.ACCEPTED_IMAGE_TYPES.includes(mimetype)) {
        throw new AppError(
            `Formato de arquivo inválido. Formatos permitidos: ${uploadConfig.ACCEPTED_IMAGE_TYPES.join(", ")}`
        );
    }

    if (size > uploadConfig.MAX_FILE_SIZE) {
        throw new AppError(`Arquivo excede o tamanho máximo de ${uploadConfig.MAX_SIZE}MB`);
    }
}