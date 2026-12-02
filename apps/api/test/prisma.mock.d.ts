import { PrismaClient } from '@prisma/client';
import { DeepMockProxy } from 'jest-mock-extended';
import { PrismaService } from '../src/prisma/prisma.service';
export type MockContext = {
    prisma: DeepMockProxy<PrismaClient>;
};
export declare const createMockContext: () => MockContext;
export declare const createPrismaServiceMock: () => DeepMockProxy<PrismaService>;
