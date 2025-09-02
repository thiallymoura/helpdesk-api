import fs from "fs";
import path from "path";

const base64Image =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMBAQEAOwAAAABJRU5ErkJggg==";

const buffer = Buffer.from(base64Image, "base64");

const filePath = path.resolve(__dirname, "src", "tests", "avatar.png");

fs.writeFileSync(filePath, buffer);

console.log(`Arquivo avatar.png criado em: ${filePath}`);