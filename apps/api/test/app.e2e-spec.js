"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const common_1 = require("@nestjs/common");
const supertest_1 = __importDefault(require("supertest"));
const app_module_1 = require("./../src/app.module");
const users_service_1 = require("./../src/users/users.service");
const bcrypt = __importStar(require("bcryptjs"));
describe('Authentication Flow (e2e)', () => {
    let app;
    const testPassword = 'Password123!';
    let hashedPassword = '';
    beforeAll(async () => {
        hashedPassword = await bcrypt.hash(testPassword, 10);
    });
    beforeEach(async () => {
        const moduleFixture = await testing_1.Test.createTestingModule({
            imports: [app_module_1.AppModule],
        })
            .overrideProvider(users_service_1.UsersService)
            .useValue({
            trouverParEmail: jest.fn().mockImplementation((email) => {
                if (email === 'test@example.com') {
                    return Promise.resolve({
                        compte_id: 1,
                        personne_id: 1,
                        email: 'test@example.com',
                        mot_de_passe_hash: hashedPassword,
                        role: 'ADMIN',
                        personne: {
                            nom: 'Doe',
                            prenom: 'John',
                            super_admin: { id_superadmin: 1 },
                        },
                    });
                }
                return Promise.resolve(null);
            }),
        })
            .compile();
        app = moduleFixture.createNestApplication();
        app.useGlobalPipes(new common_1.ValidationPipe({
            whitelist: true,
            transform: true,
        }));
        await app.init();
    });
    afterEach(async () => {
        await app.close();
    });
    let jwtToken;
    describe('/auth/login (POST)', () => {
        it('should return 401 for invalid credentials', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .post('/auth/login')
                .send({ email: 'test@example.com', password: 'wrongpassword' })
                .expect(401);
        });
        it('should return 400 for invalid email format', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .post('/auth/login')
                .send({ email: 'notanemail', password: testPassword })
                .expect(400);
        });
        it('should return JWT token on successful login', async () => {
            const response = await (0, supertest_1.default)(app.getHttpServer())
                .post('/auth/login')
                .send({ email: 'test@example.com', password: testPassword })
                .expect(200);
            expect(response.body).toHaveProperty('access_token');
            expect(response.body).toHaveProperty('user');
            jwtToken = response.body.access_token;
        });
    });
    describe('/auth/profile (GET)', () => {
        it('should return 401 if no token is provided', () => {
            return (0, supertest_1.default)(app.getHttpServer()).get('/auth/profile').expect(401);
        });
        it('should return 200 and user data if valid token is provided', () => {
            return (0, supertest_1.default)(app.getHttpServer())
                .get('/auth/profile')
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200)
                .expect((res) => {
                expect(res.body.email).toEqual('test@example.com');
                expect(res.body.nom).toEqual('Doe');
            });
        });
    });
});
//# sourceMappingURL=app.e2e-spec.js.map