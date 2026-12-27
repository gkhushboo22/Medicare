import jwt from 'jsonwebtoken';
import Doctor from '../models/Doctor.js';
export default async function doctorAuth(req,res,next){
    const authHeader = req.headers.authorization;
    // Check token
    if(!authHeader || !authHeader.startsWith("Bearer ")){
        return res.status(401).json({
            success: false,
            message: "Doctor not authorized , token missing"
        });
    }
    const token = authHeader.split(" ")[1];
    try {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            console.error("JWT_SECRET is not defined");
            return res.status(500).json({
                success: false,
                message: "Server misconfigured"
            });
        }
        const payload = jwt.verify(token, secret);
        if(payload.role && payload.role!=="doctor"){
            return res.status(403).json({
                success: false,
                message: "Access Denied(not a doctor)"
            });
        }
        // fetch doctor
        const doctor = await Doctor.findById(payload.id).select("-password");
        if(!doctor){
            return res.status(401).json({
                success: false,
                message: "Doctor not found"
            });
        }
        // Attach doctor to req
        req.doctor = doctor;
        next();
    } catch (error) {
        console.error("Doctor JWT Verfication failed: ",error);
        return res.status(401).json({
            success: false,
            message: "Token invalid or missing or expired"
        });
        
    }
}