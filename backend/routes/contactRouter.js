import express from "express";
import adminAuth from "../middlewares/adminAuth.js";
import { createContactMessage, getContactMessages } from "../controllers/contactController.js";

const contactRouter = express.Router();

contactRouter.post("/", createContactMessage);
contactRouter.get("/", adminAuth, getContactMessages);

export default contactRouter;
