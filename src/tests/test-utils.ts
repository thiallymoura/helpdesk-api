import fs from "fs";
import path from "path";

export async function clearFolder(folderPath: string) {
    try {
        const files = await fs.promises.readdir(folderPath);
        for (const file of files) {
            await fs.promises.unlink(path.resolve(folderPath, file));
        }
    } catch (error) {

    }
}