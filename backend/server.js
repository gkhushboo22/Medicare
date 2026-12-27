import express from 'express';
import cors from 'cors';
import 'dotenv/config'
import { clerkMiddleware } from '@clerk/express'
import multer from 'multer';
import {connectDB} from './config/db.js';
import doctorRouter from './routes/doctorRouter.js';
import serviceRouter from './routes/serviceRouter.js';
import appointmentRouter from './routes/appointmentRouter.js';
import serviceAppointmentRouter from './routes/serviceAppointmentRouter.js';
import contactRouter from './routes/contactRouter.js';
const app = express();
const port = process.env.PORT || 4000;
// Middleware
app.use(cors());
app.use(clerkMiddleware());
app.use(express.json({limit:"20mb"}));
app.use(express.urlencoded({limit:"20mb",extended:true}));

// DB
connectDB();
//Routes
app.use("/api/doctors",doctorRouter);
app.use("/api/services",serviceRouter);
app.use("/api/appointments",appointmentRouter);
app.use("/api/service-appointments",serviceAppointmentRouter);
app.use("/api/contact",contactRouter);
app.get('/',(req,res)=>{
    res.send("API WORKING");

});

// Error handler (Multer / upload / JSON parse errors)
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        const message =
            err.code === "LIMIT_FILE_SIZE"
                ? "Image must be 5 MB or smaller."
                : `Upload error: ${err.message}`;
        return res.status(400).json({ success: false, message });
    }
    if (err?.message === "Only image files are allowed") {
        return res.status(400).json({
            success: false,
            message: "Only PNG, JPG, JPEG, or WebP image files are allowed."
        });
    }
    if (err?.type === "entity.parse.failed") {
        return res.status(400).json({ success: false, message: "Invalid JSON payload." });
    }
    console.error("Unhandled server error:", err?.message || err);
    return res.status(500).json({ success: false, message: "Server error" });
});

app.listen(port,()=>{
    console.log(`Server is running on port ${port}`);
})