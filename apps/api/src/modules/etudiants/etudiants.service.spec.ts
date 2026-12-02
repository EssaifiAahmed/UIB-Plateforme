import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { EtudiantsService } from './etudiants.service';
import { PrismaService } from '../../prisma/prisma.service';
import { DeepMockProxy } from 'jest-mock-extended';
import { createPrismaServiceMock } from '../../../test/prisma.mock';

describe('EtudiantsService', () => {
  let service: EtudiantsService;
  let prismaMock: DeepMockProxy<PrismaService>;

  beforeEach(async () => {
    prismaMock = createPrismaServiceMock();

    // Mock interactive transactions to just execute the callback with prismaMock as `tx`
    prismaMock.$transaction.mockImplementation(async (cb: any) => {
      return cb(prismaMock);
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EtudiantsService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<EtudiantsService>(EtudiantsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const validDto = {
      nom: 'Doe',
      prenom: 'John',
      email: 'john.doe@example.com',
      password: 'password123',
      date_naissance: '2000-01-01',
      cin: 'CIN12345',
      code_apogee: 'APO12345',
      campus_id: 1,
    };

    it('should successfully create an etudiant when all data is valid', async () => {
      // Mock validation checks returning null (no conflicts)
      prismaMock.compteUtilisateur.findUnique.mockResolvedValue(null);
      prismaMock.etudiant.findUnique.mockResolvedValue(null);
      
      // Mock campus exists
      prismaMock.campus.findUnique.mockResolvedValue({ id_campus: 1 } as any);

      // Mock creation returns
      prismaMock.personne.create.mockResolvedValue({
        id_personne: 1,
        nom: validDto.nom,
        prenom: validDto.prenom,
        email: validDto.email,
      } as any);

      prismaMock.compteUtilisateur.create.mockResolvedValue({ id_compte: 1 } as any);

      prismaMock.etudiant.create.mockResolvedValue({
        id_etudiant: 1,
        code_apogee: validDto.code_apogee,
        campus_id: validDto.campus_id,
        personne_id: 1,
      } as any);

      const result = await service.create(validDto);

      expect(result).toBeDefined();
      expect(result.id_etudiant).toBe(1);
      expect(result.personne.email).toBe(validDto.email);
      expect(prismaMock.compteUtilisateur.findUnique).toHaveBeenCalledWith({
        where: { email: validDto.email },
      });
      expect(prismaMock.etudiant.create).toHaveBeenCalled();
    });

    it('should throw a ConflictException when the email already exists', async () => {
      // Mock that the account already exists
      prismaMock.compteUtilisateur.findUnique.mockResolvedValue({
        id_compte: 1,
        email: validDto.email,
      } as any);

      await expect(service.create(validDto)).rejects.toThrow(ConflictException);
      expect(prismaMock.compteUtilisateur.findUnique).toHaveBeenCalledWith({
        where: { email: validDto.email },
      });
      // Should not proceed to campus validation or creation
      expect(prismaMock.campus.findUnique).not.toHaveBeenCalled();
      expect(prismaMock.etudiant.create).not.toHaveBeenCalled();
    });
  });
});
