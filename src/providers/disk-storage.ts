import fs from 'fs';
import path from 'path';

import uploadConfig from '@/configs/upload';

class DiskStorage {

    // método para salvar os arquivos 
    async saveFile(file: string) {
        // caminho do arquivo
        const tmpPath = path.resolve(uploadConfig.TMP_FOLDER, file);
        const destPath = path.resolve(uploadConfig.UPLOADS_FOLDER, file);

        // verificando se o arquivo existe
        try {
            await fs.promises.access(tmpPath); // acessando o arquivo

        } catch (error) {
            throw new Error(`Arquivo não encontrado: ${tmpPath}`);
        }

        await fs.promises.mkdir(uploadConfig.UPLOADS_FOLDER, { recursive: true }); // criando a pasta de uploads se ela nao existir
        await fs.promises.rename(tmpPath, destPath); // movendo o arquivo para a pasta de uploads

        return file
    }

    // metodo para deletar os arquivos
    async deleteFile(file: string, type: "tmp" | "uploads") {

        // caminho do arquivo
        const pathFile =
            type === "tmp" ? uploadConfig.TMP_FOLDER : uploadConfig.UPLOADS_FOLDER;

        // verificando se o arquivo existe
        const filePath = path.resolve(pathFile, file);
        try {
            await fs.promises.stat(filePath);
        } catch {
            return;
        }

        // deletando o arquivo
        await fs.promises.unlink(filePath);
    }
}

export { DiskStorage }
