import {
  EstablishmentDetailResponse,
  EstablishmentFilterQuery,
  EstablishmentResponse,
  SellerEstablishmentDetailResponse,
  SellerEstablishmentResponse,
  toEstablishmentResponse,
  toSellerEstablishmentResponse,
  UpdateEstablishmentRequest
} from "../dtos/establishmentDto";
import { toBusinessHoursItem } from "../dtos/businessHoursDto";
import { toProductResponse } from "../dtos/productDto";
import { BusinessHours } from "../models/businessHours";
import { BusinessHoursRepository } from "../repositories/businessHoursRepository";
import { EstablishmentRepository } from "../repositories/establishmentRepository";
import { ProductRepository } from "../repositories/productRepository";
import { Establishment } from "../models/establishment";
import { ImageStorage } from "./imageStorage";
import { ScheduleService } from "./scheduleService";
import { AppError } from "../utils/appError";
import { COVERS_FOLDER } from "../utils/cloudinaryUrl";
import {
  readCoordinate,
  readEstablishmentCategory,
  readOptionalText,
  readPhoneNumber,
  readRequiredText
} from "../utils/validators";

export class EstablishmentService {
  constructor(
    private readonly establishmentRepository: EstablishmentRepository,
    private readonly businessHoursRepository: BusinessHoursRepository,
    private readonly scheduleService: ScheduleService,
    private readonly productRepository: ProductRepository,
    private readonly imageStorage: ImageStorage
  ) {}

  async create(
    ownerId: number,
    body: Record<string, unknown>
  ): Promise<SellerEstablishmentResponse> {
    const existing = await this.establishmentRepository.findByOwnerId(ownerId);
    if (existing !== null) {
      throw new AppError(409, "El vendedor ya tiene un establecimiento registrado");
    }

    const name = readRequiredText(body.name, "el nombre del establecimiento", 100);
    const category = readEstablishmentCategory(body.category);
    const description = readOptionalText(body.description, "la descripción", 255);
    const phone = readPhoneNumber(body.phone);
    const address = readRequiredText(body.address, "la dirección", 255);
    const latitude = readCoordinate(body.latitude, "la latitud", -90, 90);
    const longitude = readCoordinate(body.longitude, "la longitud", -180, 180);

    if (readOptionalText(body.coverPhotoUrl, "la foto de portada", 500) !== null) {
      throw new AppError(
        400,
        "La portada se sube como imagen en PUT /api/establishments/my-establishment/cover-photo"
      );
    }

    const establishment = await this.establishmentRepository.create({
      ownerId,
      name,
      category,
      description,
      phone,
      address,
      latitude,
      longitude,
      coverPhotoUrl: null
    });

    return this.toSellerResponse(establishment);
  }

  async getMyEstablishment(ownerId: number): Promise<SellerEstablishmentDetailResponse> {
    const establishment = await this.establishmentRepository.findByOwnerId(ownerId);
    if (!establishment) {
      throw new AppError(404, "Aún no has registrado tu establecimiento");
    }

    const hours = await this.businessHoursRepository.findByEstablishmentId(establishment.id);
    const isOpen = this.scheduleService.isEstablishmentOpen(hours);

    return {
      ...toSellerEstablishmentResponse(establishment, isOpen),
      businessHours: hours.map(toBusinessHoursItem)
    };
  }

  async updateMyEstablishment(
    ownerId: number,
    body: Record<string, unknown>
  ): Promise<SellerEstablishmentResponse> {
    const establishment = await this.establishmentRepository.findByOwnerId(ownerId);
    if (!establishment) {
      throw new AppError(404, "Aún no has registrado tu establecimiento");
    }

    const updateData: UpdateEstablishmentRequest = {};

    if (body.name !== undefined) {
      updateData.name = readRequiredText(body.name, "el nombre del establecimiento", 100);
    }
    if (body.category !== undefined) {
      updateData.category = readEstablishmentCategory(body.category);
    }
    if (body.description !== undefined) {
      updateData.description = readOptionalText(body.description, "la descripción", 255);
    }
    if (body.phone !== undefined) {
      updateData.phone = readPhoneNumber(body.phone);
    }
    if (body.address !== undefined) {
      updateData.address = readRequiredText(body.address, "la dirección", 255);
    }
    if (body.latitude !== undefined) {
      updateData.latitude = readCoordinate(body.latitude, "la latitud", -90, 90);
    }
    if (body.longitude !== undefined) {
      updateData.longitude = readCoordinate(body.longitude, "la longitud", -180, 180);
    }

    let clearsCover = false;

    if (body.coverPhotoUrl !== undefined) {
      const requested = readOptionalText(body.coverPhotoUrl, "la foto de portada", 500);

      if (requested === null) {
        updateData.coverPhotoUrl = null;
        clearsCover = establishment.coverPhotoUrl !== null;
      } else if (requested !== establishment.coverPhotoUrl) {
        throw new AppError(
          400,
          "La portada se sube como imagen en PUT /api/establishments/my-establishment/cover-photo"
        );
      }
    }

    const updated = await this.establishmentRepository.update(establishment.id, updateData);

    if (clearsCover && establishment.coverPhotoUrl !== null) {
      await this.tryRemoveImage(establishment.coverPhotoUrl);
    }

    return this.toSellerResponse(updated);
  }

  async setCoverPhoto(
    ownerId: number,
    photo: Buffer | undefined
  ): Promise<SellerEstablishmentResponse> {
    if (photo === undefined) {
      throw new AppError(400, "Selecciona una imagen para la portada");
    }

    const establishment = await this.requireOwned(ownerId);
    const image = await this.imageStorage.upload(photo, COVERS_FOLDER);

    let updated: Establishment;

    try {
      updated = await this.establishmentRepository.update(establishment.id, {
        coverPhotoUrl: image.url
      });
    } catch (error: unknown) {
      await this.tryRemoveImage(image.url);
      throw error;
    }

    if (establishment.coverPhotoUrl !== null) {
      await this.tryRemoveImage(establishment.coverPhotoUrl);
    }

    return this.toSellerResponse(updated);
  }

  async removeCoverPhoto(ownerId: number): Promise<SellerEstablishmentResponse> {
    const establishment = await this.requireOwned(ownerId);

    if (establishment.coverPhotoUrl === null) {
      return this.toSellerResponse(establishment);
    }

    const updated = await this.establishmentRepository.update(establishment.id, {
      coverPhotoUrl: null
    });

    await this.tryRemoveImage(establishment.coverPhotoUrl);

    return this.toSellerResponse(updated);
  }

  async getPublicEstablishments(
    filters: EstablishmentFilterQuery = {}
  ): Promise<EstablishmentResponse[]> {
    const establishments = await this.establishmentRepository.findAll(filters);
    if (establishments.length === 0) {
      return [];
    }

    const ids = establishments.map((e) => e.id);
    const allHours = await this.businessHoursRepository.findByEstablishmentIds(ids);

    const hoursMap = new Map<number, BusinessHours[]>();
    for (const h of allHours) {
      const list = hoursMap.get(h.establishmentId);
      if (list) {
        list.push(h);
      } else {
        hoursMap.set(h.establishmentId, [h]);
      }
    }

    const results: EstablishmentResponse[] = [];
    for (const est of establishments) {
      const hours = hoursMap.get(est.id) ?? [];
      results.push(toEstablishmentResponse(est, this.scheduleService.isEstablishmentOpen(hours)));
    }

    return results;
  }

  async getPublicDetail(id: number): Promise<EstablishmentDetailResponse> {
    const establishment = await this.establishmentRepository.findById(id);
    if (!establishment) {
      throw new AppError(404, "Establecimiento no encontrado");
    }

    const hours = await this.businessHoursRepository.findByEstablishmentId(establishment.id);
    const isOpen = this.scheduleService.isEstablishmentOpen(hours);
    const products = await this.productRepository.findByEstablishmentId(establishment.id);

    return {
      ...toEstablishmentResponse(establishment, isOpen),
      businessHours: hours.map(toBusinessHoursItem),
      products: products.map(toProductResponse)
    };
  }

  private async requireOwned(ownerId: number): Promise<Establishment> {
    const establishment = await this.establishmentRepository.findByOwnerId(ownerId);

    if (!establishment) {
      throw new AppError(404, "Aún no has registrado tu establecimiento");
    }

    return establishment;
  }

  private async toSellerResponse(
    establishment: Establishment
  ): Promise<SellerEstablishmentResponse> {
    const hours = await this.businessHoursRepository.findByEstablishmentId(establishment.id);
    const isOpen = this.scheduleService.isEstablishmentOpen(hours);

    return toSellerEstablishmentResponse(establishment, isOpen);
  }

  private async tryRemoveImage(url: string): Promise<void> {
    try {
      await this.imageStorage.deleteByUrl(url);
    } catch (error: unknown) {
      console.error("IMAGEN HUERFANA en Cloudinary, borrar a mano: " + url, error);
    }
  }
}
