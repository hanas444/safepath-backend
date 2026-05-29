"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const express_1 = require("express");
const auth_service_1 = require("./auth.service");
const authService = new auth_service_1.AuthService();
class AuthController {
    async login(req, res) {
        try {
            const validatedData = auth_service_1.loginSchema.parse(req.body);
            const { user, accessToken, refreshToken } = await authService.login(validatedData);
            // Set refresh token in HttpOnly cookie
            res.cookie('refreshToken', refreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
            });
            res.status(200).json({
                message: 'Login successful',
                user: {
                    id: user.id,
                    email: user.email,
                    role: user.role,
                },
                accessToken,
            });
        }
        catch (error) {
            res.status(401).json({ message: error.message || 'Authentication failed' });
        }
    }
    async logout(req, res) {
        res.clearCookie('refreshToken');
        res.status(200).json({ message: 'Logged out successfully' });
    }
}
exports.AuthController = AuthController;
//# sourceMappingURL=auth.controller.js.map