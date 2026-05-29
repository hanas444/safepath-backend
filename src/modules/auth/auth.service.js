"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = exports.loginSchema = void 0;
const argon2_1 = __importDefault(require("argon2"));
const prisma_1 = require("../../shared/prisma");
const jwt_utils_1 = require("../../core/auth/jwt.utils");
const zod_1 = require("zod");
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8),
});
class AuthService {
    async login(data) {
        const user = await prisma_1.prisma.user.findUnique({
            where: { email: data.email },
        });
        if (!user || !(await argon2_1.default.verify(user.passwordHash, data.password))) {
            throw new Error('Invalid credentials');
        }
        if (!user.isActive) {
            throw new Error('Account is deactivated');
        }
        const payload = { userId: user.id, role: user.role };
        const accessToken = (0, jwt_utils_1.signAccessToken)(payload);
        const refreshToken = (0, jwt_utils_1.signRefreshToken)(payload);
        return { user, accessToken, refreshToken };
    }
}
exports.AuthService = AuthService;
//# sourceMappingURL=auth.service.js.map