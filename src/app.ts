import express from "express"
import "express-async-errors"
import cors from 'cors'
import path from "path";

import { routes } from "./routes"
import { errorHandling } from "./middlewares/error-handling"

const app = express()
app.use(cors())
app.use(express.json())

app.use("/uploads", express.static(path.resolve(__dirname, "..", "tmp", "uploads")));

app.use(routes)
// Middleware de tratamento de erros
app.use(errorHandling)


export { app }